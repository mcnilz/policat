# Localized publishing and embeds

## Widget defaults and site setup

The maintainer confirmed that a custom privacy link label takes precedence. Without one, show the standard label in the widget language. Use English only if the catalog lacks that translation. The German label observed in [issue 08](../.scratch/characterization-tests/issues/08-capture-localized-administration-and-widget-workflows.md#comments) lacks a catalog entry. The general visibility check below does not verify the wording.

Operators historically supplied site content such as the Terms title and body through the administration interface. The project did not ship fixtures for these texts. During setup, enter at least an English version of essential site content so a baseline is available. In Admin → Store, follow the warning links for missing English titles and bodies on Terms of Service, Privacy policy, Imprint and Contact. These are the four public information pages configured by the operator. Supply your own wording. Explicit English entries take precedence over the global English defaults saved by the site editor. Other languages remain untouched. Run ./characterize.ps1 -Scenario site-content to check partial content, whitespace, German text and public rendering.

## Make the fallback visible in administration

When organizers edit the privacy link label, show which text visitors will see if the field stays blank and where it comes from. At widget level, account for any inherited action translation. For a standard label, show the widget language and flag an English fallback when the translation is missing. Verify the preview against the rendered widget.

During site setup, tell administrators which essential texts they need to supply in English and flag missing entries. For example, an empty Terms entry can leave the page blank.

## Reproduce the localization checks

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
