# Nation Share Feature

**Unofficial prototype developed during my APL.** This project is independent of Nation.

[Try the prototype](https://za3raxsweden.github.io/nation-share-feature/)

[Read the interactive APL report](https://za3raxsweden.github.io/nation-share-feature/report.html)

Standalone dark-themed sharing prototype. The post, original SVG illustration and surrounding navigation are static examples. There is no Nation account, API or backend integration.

## Try it locally

Run `python3 -m http.server 3000 --bind 127.0.0.1` from the project root and open [the preview](http://127.0.0.1:3000/). No build or runtime packages are required.

Store the original Nation permalink in the article’s `data-post-url` attribute in index.html. Select **Share** to see that link in the read-only Post link field. Sharing is disabled when the URL is missing or invalid. The preview address is never used as a fallback.

- LinkedIn, Facebook, WhatsApp and X open their own sharing flows. Sign-in may be required. WhatsApp and X include the sample post title.
- **Copy Link** uses the Clipboard API, then tries browser copy and finally selects the link for manual copying. Native sharing appears on supported devices.
- Escape, the close button and clicking outside dismiss the dialog.

## Security and privacy

The page loads local assets only. A content security policy restricts resources and external tabs use noopener and noreferrer. Only HTTP(S) links are accepted. Validation rejects embedded credentials, single-label hosts, common local domains, IPv6 literals and common private or loopback IPv4 addresses. This browser-side check cannot verify DNS, redirects, ownership or public accessibility. GitHub Pages addresses are rejected. Post URLs preserve parameters and fragments, so keep private tokens out of post data.

## Browser tests

Use Node.js 22 and npm.

```sh
npm ci
npx playwright install chromium
npm test
```

Set `CHROME` to an existing Chromium executable to override the bundled browser. Tests serve local files through Playwright request interception at a simulated project path. They check responsive layout, focus, URL handling, platform links, clipboard behavior and native share data. Clipboard and native APIs are simulated. No accounts or external posts are used.

GitHub Actions runs the browser tests on pushes and pull requests. The demo shares the configured Nation post, which may require sign-in.
