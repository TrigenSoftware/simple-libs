import {
  describe,
  it,
  expect
} from 'vitest'
import { parseHostedGitUrl } from './hostedGitInfo.js'
import { samples } from './hostedGitInfo.mock.js'

describe('hosted-git-info', () => {
  describe('parseHostedGitUrl', () => {
    it.each([
      ['git@github.com:acme/acme.github.io', ''],
      ['git@github.com:acme/acme.github.io.git#fix/links', '/tree/fix%2Flinks'],
      ['https://github.com/acme/acme.github.io.git', ''],
      ['git+https://github.com/acme/acme.github.io.git', ''],
      ['https://github.com/acme/acme.github.io/tree/main', '/tree/main'],
      ['github:acme/acme.github.io.git#main', '/tree/main']
    ])('should preserve dots in the project name for %s', (url, path) => {
      expect(parseHostedGitUrl(url)).toEqual({
        type: 'github',
        host: 'https://github.com',
        owner: 'acme',
        project: 'acme.github.io',
        url: `https://github.com/acme/acme.github.io${path}`
      })
    })

    it('should preserve a dotted project in a GitLab subgroup with a branch', () => {
      expect(parseHostedGitUrl('https://gitlab.com/group/subgroup/repo.js.git#fix/links')).toEqual({
        type: 'gitlab',
        host: 'https://gitlab.com',
        owner: 'group/subgroup',
        project: 'repo.js',
        url: 'https://gitlab.com/group/subgroup/repo.js/tree/fix%2Flinks'
      })
    })

    it.each([
      'http://github.com/acme/acme.github.io',
      'http://github.com/acme/acme.github.io.git',
      'https://github.com/acme/acme.github.io.git/',
      'http://github.com/acme/acme.github.io.git/tree/main'
    ])('should preserve dots in the url for %s', (url) => {
      expect(parseHostedGitUrl(url)).toEqual({
        type: 'github',
        host: 'https://github.com',
        url: 'https://github.com/acme/acme.github.io'
      })
    })

    it('should parse all samples', () => {
      samples.forEach(([url, data]) => {
        expect(parseHostedGitUrl(url)).toEqual(data)
      })
    })

    it.each([
      'git://github.com/acme/repo.git/tree/main',
      'git+https://github.com/acme/repo/tree/main',
      'https://github.com/acme/repo.git/tree/main',
      'https://github.com/acme/repo/tree/main/packages/foo'
    ])('should parse a branch page url %s', (url) => {
      expect(parseHostedGitUrl(url)).toEqual({
        type: 'github',
        host: 'https://github.com',
        owner: 'acme',
        project: 'repo',
        url: 'https://github.com/acme/repo/tree/main'
      })
    })

    it('should parse a GitLab branch page url with subgroups', () => {
      expect(parseHostedGitUrl('https://gitlab.com/group/subgroup/repo/-/tree/main/packages/foo')).toEqual({
        type: 'gitlab',
        host: 'https://gitlab.com',
        owner: 'group/subgroup',
        project: 'repo',
        url: 'https://gitlab.com/group/subgroup/repo/tree/main'
      })
    })

    it('should parse a Bitbucket branch page url', () => {
      expect(parseHostedGitUrl('https://bitbucket.org/acme/repo/src/main/packages/foo')).toEqual({
        type: 'bitbucket',
        host: 'https://bitbucket.org',
        owner: 'acme',
        project: 'repo',
        url: 'https://bitbucket.org/acme/repo/src/main'
      })
    })

    it('should parse a SourceHut branch page url', () => {
      expect(parseHostedGitUrl('https://git.sr.ht/~acme/repo/tree/main')).toEqual({
        type: 'sourcehut',
        host: 'https://git.sr.ht',
        owner: '~acme',
        project: 'repo',
        url: 'https://git.sr.ht/~acme/repo/tree/main'
      })
    })

    it('should parse a branch page url on an unknown host', () => {
      expect(parseHostedGitUrl('https://git.example.com/group/subgroup/repo/-/tree/main')).toEqual({
        type: '',
        host: 'https://git.example.com',
        owner: 'group/subgroup',
        project: 'repo',
        url: 'https://git.example.com/group/subgroup/repo/tree/main'
      })
    })

    it('should not treat a GitLab subgroup named tree as a branch page', () => {
      expect(parseHostedGitUrl('https://gitlab.com/group/team/tree/repo.git')).toEqual({
        type: 'gitlab',
        host: 'https://gitlab.com',
        owner: 'group/team/tree',
        project: 'repo',
        url: 'https://gitlab.com/group/team/tree/repo'
      })
    })
  })
})
