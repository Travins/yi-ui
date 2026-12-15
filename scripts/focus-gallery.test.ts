import assert from "node:assert/strict"
import test from "node:test"

import { releaseTarget } from "../src/registry/ui/focus-gallery/drag"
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
