import { Schema } from "effect"

export const Sections = Schema.Struct({
  projects: Schema.Boolean,
  about: Schema.Boolean,
  now: Schema.Boolean,
  garden: Schema.Boolean,
})

export type Sections = typeof Sections.Type

const production: Sections = { projects: true, about: true, now: false, garden: false }

const DevSwitch = Schema.optional(Schema.Literals(["0", "1"]))
const DevSwitches = Schema.Struct({
  SITE_DEV_PROJECTS: DevSwitch,
  SITE_DEV_ABOUT: DevSwitch,
  SITE_DEV_NOW: DevSwitch,
  SITE_DEV_GARDEN: DevSwitch,
})

export const getSections = (development: boolean, env: unknown): Sections => {
  if (!development) return production

  const switches = Schema.decodeUnknownSync(DevSwitches)(env)
  return {
    projects: switches.SITE_DEV_PROJECTS !== "0",
    about: switches.SITE_DEV_ABOUT !== "0",
    now: switches.SITE_DEV_NOW !== "0",
    garden: switches.SITE_DEV_GARDEN !== "0",
  }
}

export const ownsContentAsset = (relativePath: string, sections: Sections): boolean => {
  switch (relativePath.split("/")[0]) {
    case "projects":
      return sections.projects
    case "about":
      return sections.about
    case "now":
      return sections.now
    case "vault":
      return sections.garden
    case "essays":
    case "work":
      return true
    default:
      return false
  }
}
