import assert from 'node:assert/strict'
import test from 'node:test'
import { pageSelection, selectedPages } from '../src/utils/pageSelection.ts'
import { capacity, papers, printLayout } from '../src/utils/printLayout.ts'
import { boundedSize, fullFrame, rectify, scanSize, validFrame } from '../src/utils/scan.ts'

test('Urutan halaman PDF, duplikat, batas dan masukan rusak', () => {
  assert.deepEqual(pageSelection('', 3), [0, 1, 2])
  assert.deepEqual(pageSelection('3, 1-2, 4–2', 4), [2, 0, 1, 3, 2, 1])
  for (const invalid of ['0', '5', '1,', '2.2', '1--2', '-1', '2-7']) {
    assert.equal(pageSelection(invalid, 4), undefined)
  }
  assert.equal(pageSelection('1-501', 501), undefined)
  assert.equal(pageSelection('501', 501).length, 1)
  assert.deepEqual(selectedPages('2,1,2', 2, [90, 0, 270]), [
    { index: 1, turn: 90 },
    { index: 0, turn: 0 },
    { index: 1, turn: 270 },
  ])
})

test('Semua foto muat, tidak berimpitan, dan berada di dalam margin kertas', () => {
  const sizes = [
    { width: 2, height: 3 },
    { width: 3, height: 4 },
    { width: 4, height: 6 },
  ]
  for (const paper of papers) {
    for (const size of sizes) {
      const count = capacity(paper, size)
      assert.equal(printLayout(paper, [{ size, count }]).length, 1)
      assert.equal(printLayout(paper, [{ size, count: count + 1 }]).length, 2)
    }
    const sheets = printLayout(
      paper,
      sizes.map((size) => ({ size, count: 15 })),
    )
    assert.equal(sheets.flat().length, 45)
    for (const sheet of sheets) {
      for (const [i, a] of sheet.entries()) {
        assert.ok(a.x >= 5 && a.y >= 5)
        assert.ok(a.x + a.size.width * 10 <= paper.width - 5)
        assert.ok(a.y + a.size.height * 10 <= paper.height - 5)
        for (const b of sheet.slice(i + 1)) {
          assert.ok(
            a.x + a.size.width * 10 + 3 <= b.x ||
              b.x + b.size.width * 10 + 3 <= a.x ||
              a.y + a.size.height * 10 + 3 <= b.y ||
              b.y + b.size.height * 10 + 3 <= a.y,
          )
        }
      }
    }
  }
})

test('Sudut scan, rotasi, rasio A4 dan batas memori', () => {
  const frame = fullFrame()
  const source = { width: 1000, height: 1485 }
  assert.ok(validFrame(frame))
  assert.deepEqual(scanSize(frame, source, 'A4'), { width: 1050, height: 1485 })
  frame.unshift(frame.pop())
  assert.deepEqual(scanSize(frame, source, 'Otomatis'), { width: 1485, height: 1000 })
  assert.equal(validFrame([frame[0], frame[2], frame[1], frame[3]]), false)
  assert.deepEqual(boundedSize(6000, 4000), { width: 3000, height: 2000 })
})

test('Koreksi perspektif mengambil warna piksel di posisi yang sesuai', (t) => {
  const original = globalThis.ImageData
  t.after(() => {
    if (original) globalThis.ImageData = original
    else delete globalThis.ImageData
  })
  globalThis.ImageData = class {
    constructor(width, height) {
      this.width = width
      this.height = height
      this.data = new Uint8ClampedArray(width * height * 4)
    }
  }
  const source = new ImageData(9, 9)
  for (let i = 0; i < 81; i++) {
    source.data.set([Math.floor(i / 9) * 20, (i % 9) * 20, 50, 255], i * 4)
  }
  const job = { source, corners: fullFrame(), filter: 'Warna', shape: 'Otomatis' }
  assert.deepEqual(rectify(job).data, source.data)
  const adjusted = rectify({ ...job, brightness: 20, contrast: 50 })
  assert.equal(adjusted.data[0], 0)
  assert.equal(adjusted.data[80 * 4], 196)
  job.corners[2].x = 0.75
  job.corners[3].x = 0.25
  const center = 4 * (4 * 9 + 4)
  const pixel = rectify(job).data.subarray(center, center + 4)
  assert.deepEqual(pixel, new Uint8ClampedArray([110, 80, 50, 255]))
  const text = rectify({ ...job, filter: 'Teks' })
  assert.equal(text.data[0], 0)
  assert.equal(text.data[center], 255)
})
