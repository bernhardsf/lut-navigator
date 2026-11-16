import assert from 'node:assert/strict';
export const RELEASE_REPO='bernhardsf/lut-navigator';
export const RELEASE_IDENTITY='Bernhard Schmidt <1858271+bernhardsf@users.noreply.github.com>';
export function checkReleaseSource({path,remote,branch,status,author,committer,commitIdentities,version,manifestVersion,lockVersion}){
 assert.ok(!/(?:^|[\\/])work(?:[\\/]|$)/i.test(path),'Release from a personal checkout outside the work directory.');
 assert.ok(['https://github.com/'+RELEASE_REPO+'.git','git@github.com:'+RELEASE_REPO+'.git'].includes(remote),'Unexpected origin; expected '+RELEASE_REPO);
 assert.equal(branch,'main','Release from main.');assert.equal(status,'','Commit or stash changes before preparing a release.');
 for(const identity of [author,committer])assert.ok(identity.startsWith(RELEASE_IDENTITY+' '),'Use the personal author AND committer identity.');
 assert.deepEqual(commitIdentities,[RELEASE_IDENTITY,RELEASE_IDENTITY],'The release commit must have the personal author and committer.');
 assert.match(version,/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/,'Use numeric SemVer.');
 assert.equal(manifestVersion,version,'Synchronize manifest version.');assert.equal(lockVersion,version,'Synchronize lockfile version.');
}
export function checkReleaseAccount(user,repo){
 assert.equal(user.login,'bernhardsf','Authentication must belong to bernhardsf.');
 assert.equal(repo.full_name,RELEASE_REPO,'Unexpected GitHub destination.');assert.equal(repo.owner.login,'bernhardsf');
 assert.equal(repo.private,true,'This workflow preserves the private repository; review visibility changes separately.');
}
export function checkUnusedRelease(release,tag){assert.equal(release,null,'Release already exists; published versions are immutable.');assert.equal(tag,null,'Tag already exists; choose a new version.');}
