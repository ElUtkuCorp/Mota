const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { afterEach, beforeEach, describe, it } = require("node:test");

const Configuration = require("../../lib/Configuration");
const env = require("../../lib/res/env");

describe("Mota: escritura de la configuración", () => {
    let dir;
    let file;
    let previous;

    beforeEach(() => {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "mota-config-"));
        file = path.join(dir, "valetudo_config.json");
        previous = process.env[env.ConfigPath];
        process.env[env.ConfigPath] = file;
    });

    afterEach(() => {
        if (previous === undefined) {
            delete process.env[env.ConfigPath];
        } else {
            process.env[env.ConfigPath] = previous;
        }
        fs.rmSync(dir, { recursive: true, force: true });
    });

    it("guarda con un temporal y un rename, conserva los permisos y no deja restos", () => {
        const config = new Configuration();
        fs.chmodSync(file, 0o600);
        const inode = fs.statSync(file).ino;

        config.set("timers", { a: 1 });

        assert.notStrictEqual(fs.statSync(file).ino, inode);
        assert.strictEqual(fs.statSync(file).mode & 0o777, 0o600);
        assert.deepStrictEqual(JSON.parse(fs.readFileSync(file).toString()).timers, { a: 1 });
        assert.deepStrictEqual(fs.readdirSync(dir), ["valetudo_config.json"]);
    });

    it("si la escritura falla, la configuración anterior queda intacta", (t) => {
        const config = new Configuration();
        const before = fs.readFileSync(file).toString();

        t.mock.method(fs, "renameSync", () => {
            throw new Error("sin espacio");
        });
        config.set("timers", { a: 1 });

        assert.strictEqual(fs.readFileSync(file).toString(), before);
        assert.deepStrictEqual(fs.readdirSync(dir), ["valetudo_config.json"]);
    });
});
