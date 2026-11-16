import test from 'node:test';import assert from 'node:assert/strict';
import {checkReleaseSource,checkReleaseAccount,checkUnusedRelease,RELEASE_IDENTITY as identity} from '../scripts/lib/release-guards.mjs';
const source={path:'/Users/person/code/lut-navigator',remote:'https://github.com/bernhardsf/lut-navigator.git',branch:'main',status:'',author:identity+' 123 -0800',committer:identity+' 123 -0800',commitIdentities:[identity,identity],version:'0.5.3',manifestVersion:'0.5.3',lockVersion:'0.5.3'};
test('release rejects work checkouts, wrong remotes and either wrong commit identity',()=>{
 checkReleaseSource(source);
 for(const change of [{path:'/Users/person/work/lut-navigator'},{remote:'git@github.com:bernhard-lightmatter/lut-navigator.git'},{author:'Work <work@example.com>'},{committer:'Work <work@example.com>'},{commitIdentities:[identity,'Work <work@example.com>']}])assert.throws(()=>checkReleaseSource({...source,...change}));
});
test('release requires clean main and synchronized numeric versions',()=>{
 for(const change of [{branch:'feature'},{status:' M src/app.js'},{version:'0.5.3-beta.1'},{manifestVersion:'0.5.2'},{lockVersion:'0.5.2'}])assert.throws(()=>checkReleaseSource({...source,...change}));
});
test('release verifies authenticated personal owner and private destination',()=>{
 const repo={full_name:'bernhardsf/lut-navigator',owner:{login:'bernhardsf'},private:true};checkReleaseAccount({login:'bernhardsf'},repo);
 assert.throws(()=>checkReleaseAccount({login:'bernhard-lightmatter'},repo));assert.throws(()=>checkReleaseAccount({login:'bernhardsf'},{...repo,private:false}));
});
test('existing release or tag can never be overwritten',()=>{checkUnusedRelease(null,null);assert.throws(()=>checkUnusedRelease({draft:false},null));assert.throws(()=>checkUnusedRelease(null,{ref:'v0.5.3'}));assert.throws(()=>checkUnusedRelease({draft:true},null));});
