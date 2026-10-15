const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

// Isolate service tests from database/network initialization at module import time.
module.exports = function loadTypescript(relativePath, dependencies = {}) {
    const filename = path.resolve(__dirname, '..', relativePath);
    const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    const instance = new Module(filename);
    instance.filename = filename;
    instance.paths = Module._nodeModulePaths(path.dirname(filename));
    const nativeRequire = instance.require.bind(instance);
    instance.require = name => {
        if (Object.hasOwn(dependencies, name)) return dependencies[name];
        // Only these side-effect-free enum modules can bypass service isolation.
        const enumModules = [
            'src/enums/transaction', 'src/enums/funds',
            '../fnehite-mvp/enums/payment', '../fnehite-mvp/enums/funds', '../fnehite-mvp/constants/fund',
        ];
        const resolved = name.startsWith('@/')
            ? path.resolve(__dirname, '../../fnehite-mvp', name.slice(2))
            : path.resolve(path.dirname(filename), name);
        const enumModule = enumModules.find(module => path.resolve(__dirname, '..', module) === resolved);
        if (enumModule) return loadTypescript(enumModule + '.ts');
        if (name.startsWith('node:')) return nativeRequire(name);
        throw new Error(`Unmocked dependency ${name} in ${relativePath}`);
    };
    instance._compile(source, filename);
    return instance.exports;
};
