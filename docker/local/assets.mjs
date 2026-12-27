import { execFileSync } from 'node:child_process'
import { copyFileSync, globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, relative, resolve } from 'node:path'
import CleanCSS from 'clean-css'
import less from 'less'
import uglify from 'uglify-js'

const read = file => readFileSync(file, 'utf8')
const js = 'web/js/dist/'
const css = 'web/css/dist/'
mkdirSync(js, { recursive: true })
mkdirSync(css + 'theme', { recursive: true })

function bundle(name, ...sources) {
  const file = name + '.js'
  const input = Object.fromEntries(sources.map(path => [relative(js, path), read(path)]))
  const result = uglify.minify(input, {
    output: { comments: 'some' },
    sourceMap: { filename: file, url: file + '.map' }
  })
  if (result.error) throw result.error
  writeFileSync(js + file, result.code)
  writeFileSync(js + file + '.map', result.map)
}

bundle('policat_widget', 'node_modules/jscolor-picker/jscolor.js', 'web/js/policat_widget.js')
bundle('policat_widget_outer', 'web/js/policat_widget_outer.js')
bundle('signers', 'web/js/signers.js')
bundle('select2', 'node_modules/select2/select2.js')
bundle('jscolor', 'node_modules/jscolor-picker/jscolor.js')
bundle('chosen.jquery.min', 'node_modules/chosen-js/chosen.jquery.js')
bundle('frontend', 'node_modules/jquery-elastic/jquery.elastic.source.js', 'web/js/dashboard.js')
bundle('jquery.highlighttextarea', 'node_modules/jquery-highlightTextarea/jquery.highlighttextarea.js')

for (const name of ['frontend_print', 'frontend', 'policat_widget', 'policat_widget_variables',
  'bootstrap-custom', ...globSync('theme/*.less', { cwd: 'web/css' }).map(path => path.slice(0, -5))]) {
  const filename = 'web/css/' + name + '.less'
  const map = name + '.less.map'
  const result = await less.render(read(filename), {
    filename, math: 'always', compress: true,
    sourceMap: { sourceMapURL: basename(map), sourceMapBasepath: 'web', sourceMapRootpath: '/' }
  })
  writeFileSync(css + (name === 'frontend' ? 'frontend4' : name) + '.css', result.css)
  writeFileSync(css + map, result.map)
}

execFileSync('sass', ['--load-path=.', '--style=expanded', '--source-map',
  'web/css/bootstrap.sass', css + 'bootstrap4.css'], { stdio: 'inherit' })

function minify(name, ...paths) {
  const file = name + '.css'
  const input = Object.fromEntries(paths.map(path => [resolve(path), {
    styles: read(path),
    sourceMap: path === css + 'bootstrap4.css' ? read(path + '.map') : undefined
  }]))
  const result = new CleanCSS({
    sourceMap: true, rebase: false, level: { 1: { roundingPrecision: 'off' } }
  }).minify(input)
  if (result.errors.length) throw Error(result.errors.join('\n'))
  writeFileSync(css + file, result.styles + '\n/*# sourceMappingURL=' + file + '.map */')
  const map = result.sourceMap.toJSON()
  map.sources = map.sources.map(source => source.startsWith('../') ? source : relative(css, source))
  writeFileSync(css + file + '.map', JSON.stringify(map))
}

minify('bootstrap4.min', css + 'bootstrap4.css')
minify('select2', 'node_modules/select2/select2.css', 'node_modules/select2/select2-bootstrap.css')
minify('chosen.min', 'node_modules/chosen-js/chosen.css')
minify('jquery.highlighttextarea', 'node_modules/jquery-highlightTextarea/jquery.highlighttextarea.css')

for (const [source, target] of Object.entries({
  'jquery-widget/dist/jquery.min.js': 'jquery-widget.min.js',
  'jquery/dist/jquery.min.js': 'jquery-dashboard.min.js',
  'bootstrap/dist/js/bootstrap.min.js': 'bootstrap4.min.js',
  'popper.js/dist/umd/popper.min.js': 'popper.min.js',
  'tether/dist/js/tether.min.js': 'tether.min.js',
  'showdown/dist/showdown.min.js': 'showdown.js'
})) copyFileSync('node_modules/' + source, js + target)

for (const path of globSync('node_modules/{chosen-js,select2}/*.{png,gif}')) {
  copyFileSync(path, css + basename(path))
}
const editor = 'node_modules/markItUp!/markitup/'
for (const path of globSync('**/*.{js,html,css,png}', { cwd: editor })) {
  const target = (/\.(css|png)$/.test(path) ? css : js) + 'markitup/' + path
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(editor + path, target)
}
