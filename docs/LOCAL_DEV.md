# Local development — sentimail-client

This guide explains how to develop and test `@sentimail/client` locally without publishing to npm. Use these workflows when iterating on the client package or testing it in consuming apps (e.g. gateway) or external projects.

## Internal consumption (workspace)

Apps within the monorepo (e.g. gateway) consume `@sentimail/client` via the workspace:

1. **Add the dependency** (if not already present):

   ```json
   "@sentimail/client": "workspace:*"
   ```

   The gateway app already has this in its `package.json`.

2. **Build from the repo root:**

   ```bash
   pnpm build
   ```

   This builds all packages including `@sentimail/client`. Apps that depend on the client resolve to its built `dist/` output via workspace resolution.

3. **Build only the client:**

   ```bash
   pnpm build --filter @sentimail/client
   ```

   Or using turbo directly:

   ```bash
   pnpm turbo build --filter=@sentimail/client
   ```

4. **Build an app and its dependencies:**

   To build the gateway and everything it needs (including the client):

   ```bash
   pnpm turbo build --filter=gateway...
   ```

   The `...` suffix includes all dependencies of `gateway`.

## External testing with npm pack

To test `@sentimail/client` in a project outside this monorepo:

1. **Build the client:**

   ```bash
   cd packages/sentimail-client && pnpm build
   ```

2. **Create a tarball:**

   ```bash
   npm pack
   ```

   This produces `sentimail-client-0.0.1.tgz` in the package directory.

3. **Install in an external project:**

   ```bash
   cd /path/to/external-project
   npm install /path/to/sentimail/packages/sentimail-client/sentimail-client-0.0.1.tgz
   ```

   Or with pnpm:

   ```bash
   pnpm add /path/to/sentimail/packages/sentimail-client/sentimail-client-0.0.1.tgz
   ```

After making changes to the client, rebuild and run `npm pack` again, then reinstall the new tarball in the external project.

## pnpm link workflow

Use `pnpm link` to keep an external project pointed at your local client build for iterative development:

1. **Link the client globally (from the monorepo):**

   ```bash
   cd packages/sentimail-client
   pnpm build
   pnpm link --global
   ```

2. **Link in the external project:**

   ```bash
   cd /path/to/external-project
   pnpm link --global @sentimail/client
   ```

3. **After changes:**

   Rebuild the client in the monorepo:

   ```bash
   cd packages/sentimail-client && pnpm build
   ```

   The linked external project will use the updated `dist/` output.

## Turbo filter reference

| Command | Effect |
|--------|--------|
| `pnpm turbo build --filter=@sentimail/client` | Build only the client package |
| `pnpm turbo build --filter=gateway...` | Build gateway and all its dependencies (including client) |
