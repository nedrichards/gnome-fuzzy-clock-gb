import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GnomeDesktop from 'gi://GnomeDesktop?version=4.0';
import GObject from 'gi://GObject';

import FuzzyClock from './extension.js';
import {panel} from './shell.js';

function check(condition, message) {
    if (!condition)
        throw new Error(message);
}

const Label = GObject.registerClass({
    Signals: {destroy: {}},
    Properties: {
        'text': GObject.ParamSpec.string('text', '', '', GObject.ParamFlags.READWRITE, ''),
    },
}, class TestLabel extends GObject.Object {
    set_text(text) {
        this.text = text;
    }
});

check(GLib.getenv('GSETTINGS_BACKEND') === 'memory', 'Tests require isolated settings');
const settings = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
settings.set_boolean('clock-show-date', false);
settings.set_boolean('clock-show-weekday', false);
settings.set_boolean('clock-show-seconds', true);

const clock = new GnomeDesktop.WallClock();
const label = new Label();
clock.bind_property('clock', label, 'text', GObject.BindingFlags.SYNC_CREATE);
const menu = {_clock: clock};
panel.statusArea.dateMenu = menu;
const extension = new FuzzyClock();

function expectFailure() {
    try {
        extension.enable();
    } catch {
        return;
    }
    throw new Error('Expected activation to fail');
}

expectFailure();
menu._clockDisplay = label;
const connect = Gio.Settings.prototype.connect;
Gio.Settings.prototype.connect = function (signal, handler) {
    if (signal === 'changed::clock-show-weekday')
        throw new Error('Simulated partial connection failure');
    return connect.call(this, signal, handler);
};
expectFailure();
Gio.Settings.prototype.connect = connect;

const setText = label.set_text;
label.set_text = () => {
    throw new Error('Simulated failure after connecting signals');
};
expectFailure();
label.set_text = setText;
let staleCalls = 0;
const sync = extension._syncClockDisplay;
extension._syncClockDisplay = () => staleCalls++;
clock.notify('clock');
settings.set_boolean('clock-show-date', true);
extension._syncClockDisplay = sync;
check(staleCalls === 0 && label.text === clock.clock, 'Failed activation left a live handler');

for (let i = 0; i < 3; i++) {
    extension.enable();
    check(label.text.includes(' on '), 'Date missing on activation');
    settings.set_boolean('clock-show-date', false);
    check(!label.text.includes(' on '), 'Date setting ignored');
    settings.set_boolean('clock-show-weekday', true);
    check(label.text.includes(' on '), 'Weekday setting ignored');
    for (let second = 0; second < 60; second++) {
        clock.notify('clock');
        check(label.text !== clock.clock, 'Shell overwrote the fuzzy label');
    }
    extension.disable();
    check(label.text === clock.clock, 'Stock label was not restored');
    settings.set_boolean('clock-show-weekday', false);
    settings.set_boolean('clock-show-date', true);
    clock.notify('clock');
    check(label.text === clock.clock, 'Disabled extension still handles signals');
}

extension.enable();
let writes = 0;
const rival = label.connect('notify::text', () => {
    if (label.text !== 'Other clock' && ++writes <= 10)
        label.set_text('Other clock');
});
clock.notify('clock');
check(writes <= 2 && label.text === 'Other clock', 'Competing label writers looped');
label.disconnect(rival);
extension.disable();
check(label.text === 'Other clock', 'Disable overwrote another label');

extension.enable();
label.emit('destroy');
clock.notify('clock');
settings.set_boolean('clock-show-date', false);
check(label.text === clock.clock, 'Tick after label destruction reached the extension');
extension.disable();
