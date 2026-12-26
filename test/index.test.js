import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { apply, inject, name, parseFrontmatter, parseSkill } from '../index.js'

const skillFile = '/skills/demo/SKILL.md'
const directory = '/skills/demo'

function skillSource(frontmatter, body = '# Demo\n\nBody text.') {
  return `---\n${frontmatter}\n---\n\n${body}\n`
}

describe('parseFrontmatter', () => {
  test('parses plain, quoted and boolean values', () => {
    const parsed = parseFrontmatter(
      skillSource(
        [
          'name: demo-skill',
          'description: "A quoted description"',
          "label: 'single quoted'",
          'user-invocable: false',
          'disable-model-invocation: true',
        ].join('\n'),
      ),
    )
    assert.deepEqual(parsed.data, {
      name: 'demo-skill',
      description: 'A quoted description',
      label: 'single quoted',
      'user-invocable': false,
      'disable-model-invocation': true,
    })
    assert.equal(parsed.body.trim(), '# Demo\n\nBody text.')
  })

  test('literal block scalar preserves line breaks', () => {
    const parsed = parseFrontmatter(
      skillSource('name: demo\ndescription: |\n  first line\n  second line'),
    )
    assert.equal(parsed.data.description, 'first line\nsecond line')
  })

  test('folded block scalar joins lines with spaces', () => {
    const parsed = parseFrontmatter(
      skillSource('name: demo\ndescription: >\n  first line\n  second line'),
    )
    assert.equal(parsed.data.description, 'first line second line')
  })

  test('parses one level of nested mapping such as metadata', () => {
    const parsed = parseFrontmatter(
      skillSource(
        [
          'name: demo',
          'description: Demo skill',
          'metadata:',
          '  author: zyl54203',
          '  version: "1"',
          '  stable: true',
        ].join('\n'),
      ),
    )
    assert.deepEqual(parsed.data.metadata, {
      author: 'zyl54203',
      version: '1',
      stable: true,
    })
  })

  test('handles CRLF line endings', () => {
    const parsed = parseFrontmatter('---\r\nname: demo\r\ndescription: Demo\r\n---\r\nBody')
    assert.equal(parsed.data.name, 'demo')
    assert.equal(parsed.body, 'Body')
  })

  test('returns undefined without frontmatter', () => {
    assert.equal(parseFrontmatter('# Just a heading\n'), undefined)
  })

  test('returns undefined for unclosed frontmatter', () => {
    assert.equal(parseFrontmatter('---\nname: demo\n'), undefined)
  })
})

describe('parseSkill', () => {
  test('builds a skill with default invocation flags', () => {
    const skill = parseSkill(
      skillSource('name: demo-skill\ndescription: Demo skill'),
      directory,
      skillFile,
    )
    assert.equal(skill.name, 'demo-skill')
    assert.equal(skill.description, 'Demo skill')
    assert.deepEqual(skill.invocation, { modelInvocable: true, userInvocable: true })
    assert.equal(skill.provider, 'dsh-professional-refiner')
    assert.equal(skill.source, 'bundled')
    assert.equal(skill.rank, 600)
    assert.deepEqual(skill.resourceBase, { kind: 'directory', path: directory })
    assert.equal(skill.path, skillFile)
    assert.equal(skill.content, '# Demo\n\nBody text.')
    assert.equal('metadata' in skill, false)
  })

  test('honours invocation opt-outs and keeps metadata', () => {
    const skill = parseSkill(
      skillSource(
        [
          'name: demo-skill',
          'description: Demo skill',
          'disable-model-invocation: true',
          'user-invocable: false',
          'metadata:',
          '  author: zyl54203',
        ].join('\n'),
      ),
      directory,
      skillFile,
    )
    assert.deepEqual(skill.invocation, { modelInvocable: false, userInvocable: false })
    assert.deepEqual(skill.metadata, { author: 'zyl54203' })
  })

  test('returns undefined when there is no frontmatter', () => {
    assert.equal(parseSkill('# No frontmatter\n', directory, skillFile), undefined)
  })

  test('throws when name or description is missing or empty', () => {
    assert.throws(
      () => parseSkill(skillSource('description: Demo'), directory, skillFile),
      /frontmatter requires name and description/,
    )
    assert.throws(
      () => parseSkill(skillSource('name: demo'), directory, skillFile),
      /frontmatter requires name and description/,
    )
    assert.throws(
      () => parseSkill(skillSource('name: demo\ndescription:'), directory, skillFile),
      /frontmatter requires name and description/,
    )
  })

  test('throws on an invalid skill name', () => {
    assert.throws(
      () =>
        parseSkill(
          skillSource('name: Demo_Skill\ndescription: Demo'),
          directory,
          skillFile,
        ),
      /invalid skill name "Demo_Skill"/,
    )
  })
})

describe('apply / provider', () => {
  function registerProvider() {
    let factory
    apply({
      skills: {
        registerProvider(fn) {
          factory = fn
        },
      },
    })
    assert.equal(typeof factory, 'function')
    return factory()
  }

  test('exposes bundle name and injects skills', () => {
    assert.equal(name, 'dsh-professional-refiner')
    assert.deepEqual(inject, ['skills'])
  })

  test('list returns the bundled professional-refiner candidate', async () => {
    const provider = registerProvider()
    assert.equal(provider.name, 'dsh-professional-refiner')
    const candidates = await provider.list()
    assert.equal(candidates.length, 1)
    const [candidate] = candidates
    assert.equal(candidate.name, 'professional-refiner')
    assert.match(candidate.description, /D1–D9/)
    assert.deepEqual(candidate.invocation, { modelInvocable: true, userInvocable: true })
    assert.equal(candidate.source, 'bundled')
    assert.equal('content' in candidate, false)
  })

  test('get returns the full definition, unknown names return undefined', async () => {
    const provider = registerProvider()
    const definition = await provider.get({ name: 'professional-refiner' })
    assert.equal(definition.name, 'professional-refiner')
    assert.match(definition.content, /Professional Refiner/)
    assert.match(definition.content, /D1/)
    assert.equal(await provider.get({ name: 'no-such-skill' }), undefined)
  })

  test('list and get reject when the signal is already aborted', async () => {
    const provider = registerProvider()
    const controller = new AbortController()
    controller.abort()
    await assert.rejects(() => provider.list({ signal: controller.signal }), {
      name: 'AbortError',
    })
    await assert.rejects(
      () => provider.get({ name: 'professional-refiner' }, { signal: controller.signal }),
      { name: 'AbortError' },
    )
  })
})
