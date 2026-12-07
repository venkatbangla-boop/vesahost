# PO → T&A → PPM hosted practice acceptance

**Status:** Local practice artifact verified; not deployed. Only synthetic data belongs in this public-practice candidate.

The connected account currently exposes only the existing VESA and clinic repositories. Neither is a dedicated preview destination. Do not change either repository's Pages settings, production entry points, DNS, Admin/Commission or any older files. Do not switch the VESA Pages source to the staging branch.

## Separate preview, if approved

1. Use a dedicated empty public GitHub repository under the authorised owner for a synthetic-only preview. A public repo on GitHub Free can use Pages. [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
2. Publish exactly the reviewed runtime artifact, with its manifest and no other source folders/data, from that repo. Do not add a custom domain to the preview. [About custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages)
3. Verify the final preview origin after redirects differs from the VESA and clinic live origins. A different path is not sufficient: browser storage is shared by origin. Do not proceed if the intended preview resolves onto a protected live origin.
4. Re-fetch the hosted manifest and hash all listed files. Run the six nested entry points and four-width browser tests with synthetic data. Confirm no cross-origin app dependencies or service worker and reread actual PDF/Excel outputs. Verify the published page clearly says practice only. Do not accept a green deployment alone.
5. If acceptance fails, unpublish only the dedicated preview or restore its previous verified candidate. Nothing in this step changes the VESA live site.

Local candidate archive checksum: `fc74fd8e7b296802ecdb6e39f7d18ee2cb4886125487ba0ebd291b767bdc333f`.
