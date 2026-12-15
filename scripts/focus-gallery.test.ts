import assert from "node:assert/strict"
import test from "node:test"

import { releaseTarget } from "../src/registry/ui/focus-gallery/drag"
import {
  autoplayDelay,
  loopBuffer,
  shortest,
  wrap,
} from "../src/registry/ui/focus-gallery/config"
import { nearestIndex } from "../src/registry/ui/focus-gallery/scroll"
import { frameDelay } from "../src/registry/ui/focus-gallery/styles"

test("滚动位置四舍五入并限制在有效项内", () => {
  assert.equal(nearestIndex(2.49, 5), 2)
  assert.equal(nearestIndex(2.5, 5), 3)
  assert.equal(nearestIndex(-0.8, 5), 0)
  assert.equal(nearestIndex(5.2, 5), 4)
  assert.equal(nearestIndex(1, 1), 0)
})

test("停住再松手与减少动态效果都只就近吸附", () => {
  for (const position of [-1, 0.5, 1.49, 1.51, 8, 9.4])
    assert.equal(releaseTarget(position, 0, 300, 9), nearestIndex(position, 9))
})

test("松手时速度按项宽折算，两个方向都最多额外跨两项", () => {
  assert.equal(releaseTarget(3, 1, 300, 9), 3)
  assert.equal(releaseTarget(3, 1, 200, 9), 4)
  assert.equal(releaseTarget(3, -1, 200, 9), 2)
  assert.equal(releaseTarget(3.6, 20, 300, 9), 6)
  assert.equal(releaseTarget(3.4, -20, 300, 9), 1)
  assert.equal(releaseTarget(0.1, -10, 300, 9), 0)
  assert.equal(releaseTarget(7.9, 10, 300, 9), 8)
  assert.equal(releaseTarget(0, 10, 300, 1), 0)
})

test("脚本以相同的时间轴采样中心、相邻帧和不可见的远端", () => {
  assert.equal(frameDelay(0), "-0.5s")
  assert.equal(frameDelay(1), "-0.45s")
  assert.equal(frameDelay(-1), "-0.55s")
  assert.equal(frameDelay(15), "0s")
  assert.equal(frameDelay(-15), "-1s")
})

test("自动播放默认间隔为四秒，非正数和非法间隔不会启动计时器", () => {
  assert.equal(autoplayDelay(true), 4000)
  assert.equal(autoplayDelay(2750), 2750)
  assert.equal(autoplayDelay(2 ** 31), 2 ** 31 - 1)
  for (const value of [false, 0, -1, NaN, Infinity])
    assert.equal(autoplayDelay(value), 0)
})

test("循环每四项多露出一张，堆叠最多四张，其余最多九张", () => {
  for (const [n, expected] of [
    [5, 1],
    [7, 1],
    [8, 2],
    [12, 3],
    [24, 6],
    [36, 9],
    [48, 9],
  ] as const) {
    assert.equal(loopBuffer("flow", n), expected)
    assert.equal(loopBuffer("scale", n), expected)
    assert.equal(loopBuffer("stack", n), Math.min(4, expected))
  }
})

test("循环从 5 项起可用，轨道两侧至少各能走一步", () => {
  for (const variant of ["flow", "scale", "stack"] as const) {
    assert.equal(loopBuffer(variant, 4), 0)
    for (let count = 5; count <= 60; count++) {
      const buffer = loopBuffer(variant, count)
      assert.ok(buffer >= 1 && buffer <= (variant === "stack" ? 4 : 9))
      const last = count - 1 - buffer * 2
      const middle = Math.floor(count / 2) - buffer
      assert.ok(middle >= 1 && middle < last)
    }
  }
})

test("逻辑序号可跨多圈，首尾取最短距离，正好半圈保留方向", () => {
  assert.equal(wrap(-73, 24), 23)
  assert.equal(wrap(73, 24), 1)
  assert.equal(shortest(23, 24), -1)
  assert.equal(shortest(-23, 24), 1)
  assert.equal(shortest(-12, 24), -12)
  assert.equal(shortest(12, 24), 12)
  for (const n of [11, 12, 21, 24]) {
    for (let delta = -3 * n; delta <= 3 * n; delta++) {
      const distance = shortest(delta, n)
      assert.ok(Math.abs(distance) <= n / 2)
      assert.equal(wrap(distance, n), wrap(delta, n))
    }
  }
})
