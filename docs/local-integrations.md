# Integration boundaries for local development

Epic 4 removed Facebook page tabs, Tawk.to, XHProf/XHGui, Rapidmail, PayPal and OpenECI. Run `./characterize.ps1 retained` for contact, billing, provider settings, sharing, donations and API offsets. The following inventory records the original decisions.

Static review of the two routing files, controllers, schema, StoreTable, Composer graph and crontab at 5c64998. The checks below are for ticket 08. No provider account or live request is needed. Keep the existing petition, translation, ownership, quota, opt-in and verification logic. Do not start the historical crontab.

| Boundary and data flow | Local decision and check |
| --- | --- |
| Widget facebook module, tab templates and FacebookTab mappings use app credentials and a missing Facebook SDK. Widget sharing links also point to Facebook and Twitter. | Retire tab installation separately with routes, page mappings, SDK references and tab settings. Preserve independent sharing controls. Deny tab routes and verify no automatic share requests. |
| Frontend order and paypal modules use Store billing client credentials, Order payment state and paypal/rest-api-sdk-php. Petition donations also use an address. Bills use Dompdf, tax and product records. | Omit SDK from trial, disable pay, return, cancel and donation controls. Assert blocked routes and unchanged orders. Separate gateway removal from invoices, ticket assignments and quota checks needed for publication. |
| NewPetitionForm, EditPetitionForm, widget confirmation and openEciFetchCounterTask use petition OpenECI URLs, referrals and cURL total/country imports every five minutes. | Use ordinary petitions. Disable imports and redirects. A controlled URL should see zero hits. Retire this kind separately with its forms, totals and fields. |
| PetitionSigningForm, widget validation, policatMailer and policatDoctrineSpool serialize Swift messages in MailMessage. The minute worker and digest, recall and target jobs can send personal data. | Keep the queue and configure only Mailpit SMTP without authentication. Manually flush synthetic confirmation and verify only the sink receives it. Never print message bodies or queue contents. |
| MailexportRapidmail takes per-petition API user, password, list and field mapping. Hourly mailexport uses cURL for recipient lists and subscriber imports including optional referral data. | Leave unset and unscheduled. Check no export on confirmation and no outbound traffic when invoked with no configured list. Remove adapter and settings separately from consent and manual export. |
| Widget api_v2 exposes counts, signing lists and hashes, with PetitionApiToken and ApiTokenOffset for token operations. api_v2_incomming checks authorization and maps bounce, blocked and mixed events, potentially deleting unverified signings. | No tokens or callbacks. Deny /api/v2/ in the isolated local baseline and test rejected requests leave records intact. Keep /api/js/widget and signing routes separate from API changes. |
| Registration and signing use local checks. | The development gateway still blocks registration. Only the isolated protection scenario opens the registration form. |
| Dashboard and bootstrap4 layouts load Tawk from Store site settings. Menu partials include user name, email and a keyed hash. UtilHtmlPurifier permits YouTube and Vimeo frames. Widget styling, action content and landing URLs can reference other hosts. | Leave chat settings empty and use synthetic local content. Apply browser restrictions before rendering. Intercept all requests before navigation in a fresh context and fail on any non-loopback origin including redirects, frames and images. Report only origins. |
| frontend.php and widget.php can start UtilXhprof via properties.ini. Historical containers injected XHGui with MongoDB and Xdebug. | Omit lox/xhprof, profiler key, auto-prepend, storage and services. Check module list and ordinary requests. Remove query hooks and helper together separately. |

No background scheduler is required for these checks. A container network cannot constrain a host browser. Keep local pages closed to third-party scripts and do not use real supporter data.

## Billing and payment decision

PoliCAT is intended for self-hosted open-source use. Preserve the full billing workflow, including products, orders, tax calculation, invoices, payment status, campaign activation and quotas. Manual bank transfer is the only payment method to retain. Verify that an operator can issue an invoice and [record receipt of payment](../apps/frontend/modules/order/actions/actions.class.php#L225) without an external payment provider.

Remove integrated payment options other than bank transfer, including PayPal checkout and PayPal donation forms. Trace routes, callbacks, settings, dependencies and stored fields separately from the retained billing workflow.

## API v2 and collaboration

Collaboration between organizations is a core PoliCAT use case. Retain and modernize the [external API](../apps/widget/modules/api_v2/templates/docSuccess.php). Preserve the ability to combine counts from partner systems with PoliCAT signings for a shared action. Review access to participant lists and email hashes separately from aggregate counts.

## Profiling in production

The maintainer used profiling under real production traffic. Remove the historical XHProf request hooks and helper along with the XHGui profiling infrastructure. Keep profiling optional and support production diagnostics without a cloud service.

In Epic 7, evaluate PHP-SPX for local development and Reli for production diagnostics. Verify compatibility with the PHP 8.5 container, required privileges, data captured and overhead under comparable workloads before choosing a tool.

## Support and contact

Remove Tawk.to without replacing it with another live chat. Remove the scripts, user attributes and chat settings from both frontend layouts and their menus. Keep the [internal contact form](../apps/frontend/modules/d_home/actions/actions.class.php#L108) and ticket workflow. Let operators configure an optional support link in the backend. Verify that internal contact and ticket handling work with and without a support link and that neither layout contacts Tawk.to.

## Self-hosted bot protection

Registration and signing use local rate limits and a hidden honeypot. Administration → Local form protection enables an additional arithmetic question independently on either form. Both switches default to off. Questions expire after ten minutes, are bound to the peer IP and form, and can be accepted only once. The signing widget fetches the question from its own origin so the public cached HTML contains no answer or proof. No registration site key, secret or Google verification request is needed.

Each ten-minute window permits ten registration attempts per peer IP. Signing allows 120 attempts per IP and action, including at most ten for the same normalized address. Rejected and trapped attempts count. Wait until the window expires, then reload for a fresh question. The optional arithmetic exercise is a basic obstacle to unsophisticated automation.

The PHP workers use local file locks in the Symfony cache directory. Each of 4096 possible shards holds up to 256 keyed digests with expiry and attempt counts. The limiter rejects requests if it cannot update the shard. Cache removal resets these limits. Use a single shared locking filesystem for the workers. Independent installations or hosts without shared storage have independent counters. Configure the trusted gateway to supply the client address as REMOTE_ADDR. Application code does not trust incoming forwarded address headers.

Run `./characterize.ps1 -Scenario protection` to exercise the forms, switches and local rejection paths in an isolated project with synthetic accounts and no external network.

Verify registration and signing with synthetic requests, including repeated submissions and legitimate retries. Check that neither flow contacts Google.

## Bounce handling

Retain and modernize the provider-independent bounce interface. Keep webhooks optional, preserve [bounce fields in subscriber exports](php-modernization.md#remaining-observations) and suppress further delivery attempts to permanently undeliverable addresses.

The [hard bounce handler](../apps/widget/modules/api_v2_incomming/actions/actions.class.php#L172) checks verification independently of counting. Preserve the [administrative setting](../lib/model/doctrine/StoreTable.class.php#L335) that permits immediate deletion of unverified signings. If enabled, deleting a counted but unverified signing must reduce the public count by one. If disabled, record the bounce and keep the signing and count. Always retain verified signings, including those awaiting a separate newsletter opt-in.

Verify both settings with pending, counted unverified and verified signings. Replaying a bounce must not decrement the count twice.

## Newsletter export providers

The maintainer confirmed that Rapidmail was a customer request. Remove the Rapidmail adapter, its settings and provider-specific calls. Retain the [general newsletter export interface](../lib/mailexport/Mailexport.class.php) for future providers. Rapidmail is currently the only registered provider. Verify that an empty provider list causes no outbound requests and that opt-in handling and manual CSV exports still work.

## OpenECI removal

The maintainer confirmed that a customer requested the OpenECI integration. The European Citizens' Initiative continues, but initiatives registered since 1 January 2023 must use the [European Commission's central system](https://citizens-initiative.europa.eu/how-it-works/history_en) for online collection.

Remove the entire OpenECI integration, including its action type, embedded form, settings, API calls, scheduled counter imports and integration-specific fields. Preserve general referral functionality. The [incremental export scenario](incremental-exports.md#referral-display) currently uses OpenECI to expose a CSV column. Separate shared referral behavior from OpenECI-specific reporting and retain coverage for shared behavior on a supported action type.

## Facebook page tabs and sharing

Remove Facebook page tabs completely, including canvas and tab routes, templates, SDK references, configuration and page mappings. Preserve the independent ability to share an action.

Administrators configure the available sharing channels centrally in the backend. Organizers choose a subset for each action. Verify that two actions can show different selections and that a centrally disabled channel disappears from both, even if previously selected.

## External donation links

Keep the [external donation page link](../apps/frontend/lib/form/EditPetitionForm.class.php#L383), including [language-specific URLs and explanatory text](../apps/frontend/lib/form/TranslationForm.class.php#L274). Preserve the organizer's choice to let [widget owners edit the link and text](../apps/frontend/lib/form/EditWidgetForm.class.php#L228). Verify both permission settings and translated links independently of PayPal when removing the integration.
