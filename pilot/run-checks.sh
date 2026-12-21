set -eu
node pilot/test.mjs
node pilot/test-ui.cjs
node pilot/test-adapters.mjs
node pilot/staging/test.mjs
node pilot/build.mjs
node mobile/build.mjs
cd mobile/www
node ../../pilot/test-ui.cjs
cd ../..
(cd mobile && npm run build)
node pilot/test-connected.mjs
