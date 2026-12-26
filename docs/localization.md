# Localized publishing and embeds

With the [characterization prerequisites](characterization.md), run from the checkout root in PowerShell 7.

```powershell
./characterize.ps1 -Scenario localization
```

The synthetic organizer logs in, creates a campaign and petition, and publishes English and German translations. Each active translation produces its own widget through Save & view. The translation list must show two active entries.

The host serves the generated snippets on separate paths at a different loopback origin from the application. Each visit starts with its own empty cookie jar. Both browsers use the same en-US locale so that a German embed must supply its own language. Check the iframe language, authored petition body, translated signing button, zero participant label, name, email, country and privacy controls. Each session checks for successful nonempty responses from the widget stylesheet, jQuery and widget script. The shared network guard rejects requests outside the two local origins and HTTP errors for scripts, stylesheets and images.

## Local review

On success the command prints a unique directory under `.local/screenshots/`. Run again on the revision to compare. Open matching files side by side at the same zoom. Chromium uses a 1280 × 960 viewport and full-page captures with animations disabled.

- `translations.png` shows the campaign and action context, translation statuses and widget creation controls.
- `widget-en.png` and `widget-de.png` show the public forms. Check wrapping, accents, counter placement and whether the complete form fits inside the frame.

Keep these images local, including when reporting a discrepancy. Record only the revisions, affected language and a sanitized description. Delete the run's screenshot directory after review. The [signing scenario](characterization.md) separately covers the counter changing after confirmation.
