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
