const fs = require('fs');
const path = require('path');
const babel = require('@babel/core');

const projectRoot = path.resolve(__dirname, '..');
const sourceRoot = `${path.join(projectRoot, 'src')}${path.sep}`;
const originalJsLoader = require.extensions['.js'];

require.extensions['.js'] = (module, filename) => {
    if (!filename.startsWith(sourceRoot)) {
        originalJsLoader(module, filename);
        return;
    }

    const source = fs.readFileSync(filename, 'utf8');
    const transformed = babel.transformSync(source, {
        filename,
        presets: [
            ['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }]
        ],
        sourceType: 'module'
    });

    module._compile(transformed.code, filename);
};
