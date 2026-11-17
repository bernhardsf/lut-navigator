import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogs,locales} from '../src/locales.js';
const placeholders=text=>[...text.matchAll(/\{\w+\}/g)].map(match=>match[0]).sort();
test('all translations cover the same interface and preserve substitution fields',()=>{
 const keys=Object.keys(catalogs.ja).sort();
 assert.deepEqual(locales.map(locale=>locale.code),['en','ja','es','de']);
 for(const [locale,catalog] of Object.entries(catalogs)){
  assert.deepEqual(Object.keys(catalog).sort(),keys,locale);
  for(const [source,translation] of Object.entries(catalog)){
   assert.ok(translation.trim(),`${locale}: ${source}`);
   assert.deepEqual(placeholders(translation),placeholders(source),`${locale}: ${source}`);
  }
 }
});

test('native effect and asset errors have translations in every supported locale',async()=>{
 const {readFile}=await import('node:fs/promises');
 const sources=await Promise.all(['../src/adapters/native-color.js','../src/core/color-asset.js'].map(path=>readFile(new URL(path,import.meta.url),'utf8')));
 const messages=sources.flatMap(source=>[...source.matchAll(/throw Error\('([^']+)'\)/g)].map(match=>match[1]));
 messages.push('Select only one video clip; linked audio can stay selected.','Select a video clip in the timeline, then click a LUT.','LUT Navigator Color was added, but the LUT change was not confirmed: {reason}');
 for(const message of messages)for(const [locale,catalog]of Object.entries(catalogs))assert.ok(catalog[message],`${locale}: ${message}`);
});
