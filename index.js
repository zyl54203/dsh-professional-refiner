/**
 * dsh-professional-refiner bundle entry: registers the packaged
 * `skills/professional-refiner/SKILL.md` bundle on `ctx.skills`.
 * @module dsh-professional-refiner
 */

import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BUNDLED_SKILL_RANK = 600
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PROVIDER_NAME = 'dsh-professional-refiner'
const SKILLS_ROOT = fileURLToPath(new URL('./skills/', import.meta.url))

export const name = 'dsh-professional-refiner'
export const inject = ['skills']

export function apply(ctx) {
  ctx.skills.registerProvider(() => ({
    name: PROVIDER_NAME,
    async list(options) {
      options?.signal?.throwIfAborted()
      const listed = await loadSkills(options?.signal)
      options?.signal?.throwIfAborted()
      return listed.map(toCandidate)
    },
    async get(candidate, options) {
      options?.signal?.throwIfAborted()
      const listed = await loadSkills(options?.signal)
      const skill = listed.find((entry) => entry.name === candidate.name)
      return skill === undefined ? undefined : toDefinition(skill)
    },
  }))
}

async function loadSkills(signal) {
  const entries = await readdir(SKILLS_ROOT, { withFileTypes: true, signal })
  const skills = []
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
    signal?.throwIfAborted()
    const directory = join(SKILLS_ROOT, entry.name)
    const skillFile = join(directory, 'SKILL.md')
    const parsed = parseSkill(await readFile(skillFile, 'utf8'), directory, skillFile)
    if (parsed !== undefined) skills.push(parsed)
  }
  return [...skills].sort((left, right) => left.name.localeCompare(right.name))
}

// Exported for unit tests; not part of the bundle's public contract.
export function parseSkill(raw, directory, skillFile) {
  const parsed = parseFrontmatter(raw)
  if (parsed === undefined) return undefined
  const data = parsed.data
  const skillName = typeof data.name === 'string' ? data.name.trim() : undefined
  const description = typeof data.description === 'string' ? data.description.trim() : undefined
  if (!skillName || !description) {
    throw new Error(`${PROVIDER_NAME}: ${skillFile} frontmatter requires name and description`)
  }
  if (!SKILL_NAME.test(skillName)) {
    throw new Error(`${PROVIDER_NAME}: invalid skill name "${skillName}"`)
  }
  return {
    name: skillName,
    description,
    ...(typeof data.metadata === 'object' && data.metadata !== null && !Array.isArray(data.metadata)
      ? { metadata: data.metadata }
      : {}),
    invocation: {
      modelInvocable: data['disable-model-invocation'] !== true,
      userInvocable: data['user-invocable'] !== false,
    },
    provider: PROVIDER_NAME,
    source: 'bundled',
    resourceBase: { kind: 'directory', path: directory },
    rank: BUNDLED_SKILL_RANK,
    locator: skillFile,
    path: skillFile,
    content: parsed.body.trim(),
  }
}

// Exported for unit tests; not part of the bundle's public contract.
export function parseFrontmatter(raw) {
  const lines = raw.split(/\r?\n/)
  if (lines[0]?.trim() !== '---') return undefined
  let end = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === '---') {
      end = i
      break
    }
  }
  if (end < 0) return undefined
  const data = {}
  let i = 1
  while (i < end) {
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i])
    if (match === null) {
      i += 1
      continue
    }
    const key = match[1]
    const rawValue = match[2].trim()
    if (/^[|>][+-]?$/.test(rawValue)) {
      i += 1
      const block = []
      while (i < end) {
        const blockLine = lines[i]
        if (blockLine.trim() === '') {
          block.push('')
          i += 1
          continue
        }
        if (!/^\s/.test(blockLine)) break
        block.push(blockLine)
        i += 1
      }
      while (block.length > 0 && block[block.length - 1].trim() === '') block.pop()
      const indents = block
        .filter((line) => line.trim() !== '')
        .map((line) => line.length - line.trimStart().length)
      const indent = indents.length > 0 ? Math.min(...indents) : 0
      const text = block.map((line) => line.slice(Math.min(indent, line.length))).join('\n').trim()
      data[key] = rawValue.startsWith('>') ? text.replace(/\n+/g, ' ').trim() : text
      continue
    }
    if (rawValue === '') {
      // One level of nested mapping, e.g. `metadata:` followed by
      // indented `key: value` lines.
      const nested = {}
      let j = i + 1
      while (j < end) {
        const nestedMatch = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[j])
        if (nestedMatch === null) break
        nested[nestedMatch[1]] = parseScalar(nestedMatch[2].trim())
        j += 1
      }
      if (j > i + 1) {
        data[key] = nested
        i = j
        continue
      }
    }
    data[key] = parseScalar(rawValue)
    i += 1
  }
  return { data, body: lines.slice(end + 1).join('\n') }
}

function parseScalar(rawValue) {
  if (rawValue === 'true' || rawValue === 'false') return rawValue === 'true'
  if (
    rawValue.length >= 2 &&
    ((rawValue.startsWith('"') && rawValue.endsWith('"')) ||
      (rawValue.startsWith("'") && rawValue.endsWith("'")))
  ) {
    return rawValue.slice(1, -1)
  }
  return rawValue
}

function toCandidate(skill) {
  return {
    name: skill.name,
    description: skill.description,
    ...(skill.metadata !== undefined ? { metadata: skill.metadata } : {}),
    invocation: skill.invocation,
    provider: skill.provider,
    source: skill.source,
    resourceBase: skill.resourceBase,
    rank: skill.rank,
    locator: skill.locator,
    path: skill.path,
  }
}

function toDefinition(skill) {
  return {
    name: skill.name,
    description: skill.description,
    ...(skill.metadata !== undefined ? { metadata: skill.metadata } : {}),
    invocation: skill.invocation,
    provider: skill.provider,
    source: skill.source,
    resourceBase: skill.resourceBase,
    path: skill.path,
    content: skill.content,
  }
}
