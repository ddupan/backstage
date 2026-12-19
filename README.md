# Homelab Backstage

The developer portal for the homelab. It is an independent application repository;
Kubernetes and Flux deployment declarations live in `homelab-infra`.

See [the architecture boundaries](docs/architecture.md) before adding deployment
or automation features.

Create a local environment (do not commit tokens), then start the app:

```sh
export GITHUB_APP_ID=replace-me
export GITHUB_APP_CLIENT_ID=replace-me
export GITHUB_APP_CLIENT_SECRET=replace-me
export GITHUB_APP_PRIVATE_KEY="$(cat replace-me.pem)"
export AUTH_OIDC_CLIENT_ID=backstage
export AUTH_OIDC_CLIENT_SECRET=replace-me
export AUTH_SESSION_SECRET=replace-with-at-least-33-characters
```

```sh
yarn install
yarn start
```

The catalog polls every repository in the `ddupan` GitHub organization for a root-level
`catalog-info.yaml`, as the `ddupan-backstage` GitHub App (read-only, plus Actions write for
re-running workflows from the GitHub Actions tab); its credentials are in Bao
`kv/k8s/backstage-github-app`. The GitHub plugins call the API as the signed-in user, who connects a
GitHub account through the same App the first time a tab needs it. CI (GitHub Actions) builds on a
GitHub-hosted runner and pushes the image to Zot from the homelab ARC runner (`runs-on: homelab`) with a
short-lived `aud=zot` JWT-SVID obtained through spire-identity-exchange; no long-lived registry password
belongs in repository secrets.

Human login goes directly to the homelab OIDC issuer (iam-login, sso.ddupan.top), as Gitea does. See
[authentication](docs/authentication.md) for the client registration contract.
