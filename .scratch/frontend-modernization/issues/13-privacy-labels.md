# 13: Localize and preview the privacy label

**What to build:** Show organizers the wording supporters will see and give German widgets a German default.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Resolve the widget override first, followed by the action translation, the standard label in the widget language and finally English only for a missing translation. Add the German catalog entry.
- [x] Show the effective label and its source when the field is blank in action and widget editing. Identify the language and flag English fallback without saving the preview as an override.
- [x] Extend the localization journey with English and German anonymous embeds using the same browser locale. Compare previews, linked wording and destinations for blank, inherited, custom and cleared values. Exercise a missing translation separately.
- [x] Verify required consent behavior is unchanged and compare the resulting form screenshots.

## Resolution

The localization and privacy-labels scenarios passed with the same browser locale. Both standard and overridden links open the synthetic terms without checking consent. The signup journey covers required consent. Widget previews use the same owner substitutions as public labels. The test checks a synthetic name in inherited and overridden text. The German label now uses the catalog instead of English. See [localization](../../../docs/localization.md).
