import { spawn } from 'child_process'
import { Readable } from 'stream'
import {
  describe,
  it,
  expect
} from 'vitest'
import {
  toArray,
  mergeReadables,
  splitStream,
  firstFromStream,
  parseJsonStream
} from './index.js'

function stream(id: string, time: number) {
  // oxlint-disable-next-line prefer-template no-template-curly-in-string
  const child = spawn('node', ['-e', '(async () => { for (let i = 0; i < 10; i++) { await new Promise(r => setTimeout(r, ' + time + ')); console.log(`' + id + '${i}`) }})()'])

  return child.stdout
}

function byteStream(text: string) {
  return Readable.from(Array.from(Buffer.from(text), byte => Buffer.from([byte])))
}

describe('stream-utils', () => {
  describe('mergeReadables', () => {
    it('should merge multiple readable streams', async () => {
      const stream1 = stream('a', 10)
      const stream2 = stream('b', 25)
      const merged = mergeReadables({
        a: stream1,
        b: stream2
      })
      const result = await toArray(merged)

      expect(result).toHaveLength(20)
    })
  })

  describe('splitStream', () => {
    it('should split strings stream by separator', async () => {
      const stream = Readable.from([
        '1 2',
        ' 3',
        ' 4 5 6'
      ])
      const result = await toArray(splitStream(stream, ' '))

      expect(result).toEqual([
        '1',
        '2',
        '3',
        '4',
        '5',
        '6'
      ])
    })

    it('should keep characters split between chunks', async () => {
      const result = await toArray(splitStream(byteStream('é 日本 🎉'), ' '))

      expect(result).toEqual([
        'é',
        '日本',
        '🎉'
      ])
    })
  })

  describe('firstFromStream', () => {
    it('should return the first element', async () => {
      const stream = Readable.from([
        '1 2',
        ' 3',
        ' 4 5 6'
      ])
      const result = await firstFromStream(stream)

      expect(result).toEqual('1 2')
    })

    it('should return null if the stream is empty', async () => {
      const stream = Readable.from([])
      const result = await firstFromStream(stream)

      expect(result).toEqual(null)
    })
  })

  describe('parseJsonStream', () => {
    it('should parse stream of json objects', async () => {
      const stream = Readable.from([
        '[1]\n[2]\n',
        '[3]\n',
        '[4]\n[5]\n[6]'
      ])
      const result = await toArray(parseJsonStream(stream))

      expect(result).toEqual([
        [1],
        [2],
        [3],
        [4],
        [5],
        [6]
      ])
    })

    it('should keep characters split between chunks', async () => {
      const result = await toArray(parseJsonStream(byteStream('["é"]\n["日本"]\n["🎉"]')))

      expect(result).toEqual([
        ['é'],
        ['日本'],
        ['🎉']
      ])
    })

    it.each([/\n/g, /\n/y])('should ignore flags of delimiter %s', async (delimiter) => {
      const stream = Readable.from([
        '12345\n',
        '1\n2'
      ])
      const result = await toArray(parseJsonStream(stream, delimiter))

      expect(result).toEqual([
        12345,
        1,
        2
      ])
    })
  })
})
