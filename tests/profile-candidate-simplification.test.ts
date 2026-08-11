/// <reference path="../typings/index.d.ts" />

export {}

declare const require: (name: string) => any
declare const __dirname: string

const fs = require('fs')
const path = require('path')

const profileTs = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.ts'), 'utf8')
const profileWxml = fs.readFileSync(path.join(__dirname, '../miniprogram/pages/profile/profile.wxml'), 'utf8')

assertDoesNotInclude(profileTs, "title: '谁看过我'")
assertDoesNotInclude(profileTs, "title: '想找什么工作'")
assertDoesNotInclude(profileTs, "title: '期望薪资'")
assertDoesNotInclude(profileWxml, '期望薪资')
assertDoesNotInclude(profileTs, '请选择期望薪资')
assertIncludes(profileTs, "'不要打扰'")
assertIncludes(profileTs, "'DO_NOT_DISTURB'")

function assertDoesNotInclude(actual: string, unexpected: string): void {
  if (actual.includes(unexpected)) {
    throw new Error(`Expected source not to include "${unexpected}"`)
  }
}

function assertIncludes(actual: string, expected: string): void {
  if (!actual.includes(expected)) {
    throw new Error(`Expected source to include "${expected}"`)
  }
}
