# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS and vanilla JavaScript, no build step. Confirmed by the brief: it is uploaded to GitHub Pages.

## Users

- **Presenter (primary).** A Metrix team member showing the OCR module to colleagues and stakeholders (Product Owner, SEDESOC users), live, on a laptop or a phone. Needs it to work in one pass without explaining the plumbing.
- **Audience.** People who know the Programas Sociales module (Gestor, Revisor, Titular) and want to see what the reviewer would see, not how the service is built.

## Product Purpose

A throwaway demo page that exercises the deployed OCR API the way the Programas Sociales module will: the citizen's expediente on one side, a document upload, and the reviewer's view of the result (score band, per-field checks, read data, suggested correction). It exists to show OCR results, not to be part of the product. Success: someone uploads a sample or their own test document and the score, checks and suggested observation are understandable in seconds.

## Operating Context

- Source of truth for behaviour: the Programas Sociales ficha técnica. Cap. 13 (review with OCR: score bands >=85 / 65-84 / <65, "Validar score alto", per-document checks tipo/nombre/CURP/domicilio/vigencia, "el OCR asiste; las personas deciden"), cap. 14 (correction with a frequent-observations list), cap. 10 (document upload and reuse rules), cap. 28 (the API contract).
- The API is `POST /ocr/analizar`. In production Laravel sends a signed `documento_url`. A browser cannot do that without storage, so the page uses a demo-only upload endpoint (`/ocr/demo/analizar`) for files, and the real contract for the bundled sample documents.
- Hosted on GitHub Pages (HTTPS, static). The API key is typed by the presenter and held only in `sessionStorage`; it is never in the repository.

## Capabilities and Constraints

- Document types follow the API catalog: INE, CURP, comprobante de domicilio, acta, boleta, kárdex, predial, carta compromiso, recibo de beca. Vigencia rule of the comprobante is 3 months (cap. 7).
- `expediente` is the beneficiary (the student); `titular_documento` is the tutor, for INE / comprobante / predial. This is the contract extension the team approved.
- The API accepts up to ~4 MB per upload (Vercel body limit), so images are downscaled in the browser before sending.
- The OCR never approves on its own. The page must not show an "approved" state, only a recommendation and the reviewer's simulated actions.
- INFERRED (not confirmed): Spanish (Mexico) UI copy; visual identity taken from the Metrix CRM tokens in `G:\Metrix\CRMlocal\FRONTEND_D\CentralSystem-2.0frontend\src\index.css` (green `#7ED600`, navy dark mode, light mode) and Geist as the ficha specifies. The Metrix design system itself was not available, so this is a reasonable reading of it.

## Brand Commitments

Metrix: green primary, light and dark modes, mobile-first, Geist (ficha, F0 and Definition of Done).

## Evidence on Hand

- Three synthetic sample documents (made-up person, valid-format CURP) served by the API itself. No real documents are in this project and none must be added.
- No real screenshots of the Programas Sociales prototype (`Metrix_Programas_Sociales_v1.html` is referenced by the roadmap but is not in the repository).

## Product Principles

1. Show what the reviewer decides, not what the model computed: the band, the reasons, the suggested correction.
2. The OCR assists and a person decides; the page never says "approved" on its own.
3. A failure is a first-class result (corrupt file, wrong key, API asleep, too large) and gets a plain message with the recovery.
4. Nothing about a person leaves the browser except to the OCR API. The page carries no warning banner: the presenter and one colleague are the only users and chose to remove it.

## Accessibility & Inclusion

Keyboard operable, visible focus, contrast >= 4.5:1 in both themes, `prefers-reduced-motion` respected, touch targets >= 44px, works at 360px width. Spanish copy.
