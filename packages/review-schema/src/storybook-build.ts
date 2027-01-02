import { z } from 'zod'

export const STORYBOOK_BUILD_SCHEMA_ID = 'titan-review/storybook@1'

const MAX_PATH = 512

const sha40 = z.string().regex(/^[0-9a-f]{40}$/, 'must be 40 lower-case hex characters')
const sha256 = z.string().regex(/^[0-9a-f]{64}$/, 'must be 64 lower-case hex characters')

const BuildFileSchema = z.object({
  /** Relative to `storybook/static`, `/`-separated. */
  path: z.string().min(1).max(MAX_PATH),
  sha256,
  bytes: z.number().int().nonnegative(),
})

/**
 * The `storybook/storybook.json` sidecar `titan-review build --storybook-build` writes beside a
 * round: which commit its static Storybook was built from, and every file by sha256. It checks the
 * shape only; whoever copies the files still checks that each `path` is safe to write.
 */
export const StorybookBuildSchema = z.object({
  schema: z.literal(STORYBOOK_BUILD_SCHEMA_ID),
  /** `owner/name` of the tree's origin. */
  repo: z.string().regex(/^[^/\s]+\/[^/\s]+$/, 'must be owner/name'),
  sha: sha40,
  /** The tree had uncommitted changes when the build started. */
  dirty: z.boolean(),
  builtAt: z.string(),
  storybookVersion: z.string(),
  /** How many stories (not docs entries) the build's index.json lists. */
  storyIds: z.number().int().nonnegative(),
  files: z.array(BuildFileSchema),
})

export type StorybookBuild = z.infer<typeof StorybookBuildSchema>
export type StorybookBuildFile = z.infer<typeof BuildFileSchema>
