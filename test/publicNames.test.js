const test=require('node:test');const assert=require('node:assert/strict');const {publicNames}=require('../services/minecraftService');
test('anonymous player placeholders are ignored',()=>assert.deepEqual(publicNames([{name:'Anonymous Player',id:'00000000-0000-0000-0000-000000000000'}]),[]));
test('only disclosed Java names are returned',()=>assert.deepEqual(publicNames([{name:'Valid_Player',id:'12345678-1234-1234-1234-123456789abc'},{name:'Valid_Player',id:'12345678-1234-1234-1234-123456789abc'},{name:'bad name',id:'123'}]),['Valid_Player']));
