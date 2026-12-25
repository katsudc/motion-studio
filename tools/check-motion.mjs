import assert from 'node:assert/strict';
import {samples,shutter,smear,track} from './motion.mjs';
const times=[];
shutter({save(){},restore(){}},30,50,(_,t)=>times.push(t),4);
assert.equal(times.length,4);
assert.equal(times.reduce((x,y)=>x+y)/4,30);
assert.equal(samples(0),1);
assert.equal(track([[0,0],[10,20]],5),10);
assert.equal(smear([255,255,255,255,0,0,0,255],2,1,1,0,2)[4],180);
