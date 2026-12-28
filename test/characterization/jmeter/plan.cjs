// Keep variable data in the disposable CSV, never interpolate it into XML or scripts.
function request(label, path, assertion = '') {
  const profile = label === 'submit' && require('node:fs').existsSync('/exchange/spx-key')
  const post = label === 'submit' || label === 'confirm'
  return `
    <HTTPSamplerProxy guiclass="HttpTestSampleGui" testclass="HTTPSamplerProxy" enabled="true" testname="${label}">
      <stringProp name="HTTPSampler.domain">127.0.0.1</stringProp>
      <stringProp name="HTTPSampler.protocol">http</stringProp>
      <stringProp name="HTTPSampler.path">${path}</stringProp>
      <stringProp name="HTTPSampler.method">${post ? 'POST' : 'GET'}</stringProp>
      <stringProp name="HTTPSampler.connect_timeout">3000</stringProp>
      <stringProp name="HTTPSampler.response_timeout">10000</stringProp>
      <boolProp name="HTTPSampler.follow_redirects">false</boolProp>
      <boolProp name="HTTPSampler.auto_redirects">false</boolProp>
      <boolProp name="HTTPSampler.postBodyRaw">${post}</boolProp>
      <elementProp name="HTTPsampler.Arguments" elementType="Arguments">
        <collectionProp name="Arguments.arguments">
          ${post ? `<elementProp name="" elementType="HTTPArgument">
            <boolProp name="HTTPArgument.always_encode">false</boolProp>
            <stringProp name="Argument.value">\${body}</stringProp>
          </elementProp>` : ''}
        </collectionProp>
      </elementProp>
    </HTTPSamplerProxy>
    <hashTree>
      <HeaderManager guiclass="HeaderPanel" testclass="HeaderManager" enabled="true" testname="Sample"><collectionProp name="HeaderManager.headers">
        <elementProp name="" elementType="Header">
          <stringProp name="Header.name">X-Load-Sample</stringProp>
          <stringProp name="Header.value">\${index}</stringProp>
        </elementProp>
        ${profile ? `
        <elementProp name="" elementType="Header">
          <stringProp name="Header.name">Cookie</stringProp>
          <stringProp name="Header.value">SPX_ENABLED=1; SPX_BUILTINS=1; SPX_KEY=\${__FileToString(/exchange/spx-key)}</stringProp>
        </elementProp>` : ''}
        ${post ? `
        <elementProp name="" elementType="Header">
          <stringProp name="Header.name">Content-Type</stringProp>
          <stringProp name="Header.value">application/x-www-form-urlencoded</stringProp>
        </elementProp>
        ${label === 'confirm' ? '<elementProp name="" elementType="Header"><stringProp name="Header.name">Cookie</stringProp><stringProp name="Header.value">${cookie}</stringProp></elementProp>' : ''}
        ` : ''}
      </collectionProp></HeaderManager><hashTree/>
      <JSR223Assertion guiclass="TestBeanGUI" testclass="JSR223Assertion" enabled="true" testname="Check ${label}">
        <stringProp name="scriptLanguage">groovy</stringProp>
        <stringProp name="cacheKey">true</stringProp>
        <stringProp name="script"><![CDATA[
          assert prev.responseCode == '200'
          def text = prev.responseDataAsString
          ${assertion}
        ]]></stringProp>
      </JSR223Assertion><hashTree/>
    </hashTree>`
}

const submit = [
  request('script', '/api/js/widget/${widget}', String.raw`
    def match = text.replace('\\/', '/') =~ /"url"\s*:\s*"([^"]+)"/
    assert match.find()
    def prefix = 'http://127.0.0.1/sign/' + vars.get('widget') + '/'
    def url = match.group(1)
    assert url.startsWith(prefix)
    assert url.substring(prefix.length()) ==~ /[0-9a-f]+/
    vars.put('path', url.substring('http://127.0.0.1'.length()))
  `),
  request('page', '${path}', `assert text.contains('petition_signing[email]')`),
  request('submit', '${path}', `
    def response = new groovy.json.JsonSlurper().parseText(text)
    assert !(response.extra instanceof Map && response.extra.containsKey('code'))
    if (vars.get('expected') == 'duplicate') {
      assert response.isValid
      assert response.errors.extra.code == 'confirmation'
    } else {
      assert response.isValid
    }
  `)
]
const confirm = [request('confirm', '${path}')]

module.exports = (phase, threads) => `<?xml version="1.0" encoding="UTF-8"?>
<jmeterTestPlan version="1.2" properties="5.0">
<hashTree>
  <TestPlan guiclass="TestPlanGui" testclass="TestPlan" enabled="true" testname="Local signing"/><hashTree>
    <ThreadGroup guiclass="ThreadGroupGui" testclass="ThreadGroup" enabled="true" testname="Supporters">
      <stringProp name="ThreadGroup.num_threads">${threads}</stringProp>
      <stringProp name="ThreadGroup.ramp_time">0</stringProp>
      <stringProp name="ThreadGroup.on_sample_error">stopthread</stringProp>
      <elementProp name="ThreadGroup.main_controller" elementType="LoopController">
        <stringProp name="LoopController.loops">-1</stringProp>
      </elementProp>
    </ThreadGroup>
    <hashTree>
      <CSVDataSet guiclass="TestBeanGUI" testclass="CSVDataSet" enabled="true" testname="Local widgets">
        <stringProp name="filename">widgets.csv</stringProp>
        <stringProp name="variableNames">${phase === 'submit' ? 'widget,body,expected,index' : 'path,cookie,body,index'}</stringProp>
        <stringProp name="delimiter">,</stringProp>
        <stringProp name="shareMode">shareMode.all</stringProp>
        <boolProp name="recycle">false</boolProp>
        <boolProp name="stopThread">true</boolProp>
      </CSVDataSet><hashTree/>
      ${(phase === 'submit' ? submit : confirm).join('')}
    </hashTree>
  </hashTree>
</hashTree>
</jmeterTestPlan>`
