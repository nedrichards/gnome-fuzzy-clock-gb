import Gio from 'gi://Gio';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {createPanelFormatter} from './fuzzyTime.js';

export default class FuzzyClockGbExtension extends Extension {
    enable() {
        const dateMenu = Main.panel.statusArea.dateMenu;
        if (!dateMenu?._clock || !dateMenu._clockDisplay)
            throw new Error('GNOME Shell date menu clock or label is unavailable');

        this._settings = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        this._clock = dateMenu._clock;
        this._clockDisplay = dateMenu._clockDisplay;
        this._signalHandles = [];

        // Shell binds clock to text first. Watching text as well would react
        // to our own writes and compete with other label customisations.
        try {
            // Shell can destroy the label before the last tick during logout.
            const destroyId = this._clockDisplay.connect('destroy', () => this._disconnect());
            this._signalHandles.push([this._clockDisplay, destroyId]);
            const clockId = this._clock.connect('notify::clock', () => this._syncClockDisplay());
            this._signalHandles.push([this._clock, clockId]);
            for (const key of ['clock-show-date', 'clock-show-weekday']) {
                const id = this._settings.connect(`changed::${key}`, () => this._syncSettings());
                this._signalHandles.push([this._settings, id]);
            }

            this._syncSettings();
        } catch (error) {
            this.disable();
            throw error;
        }
    }

    disable() {
        const display = this._clockDisplay;
        const clock = this._clock;
        const lastLabel = this._lastLabel;
        this._disconnect();

        if (display && display.text === lastLabel)
            display.set_text(clock.clock);
    }

    _disconnect() {
        for (const [object, id] of this._signalHandles ?? [])
            object.disconnect(id);

        this._signalHandles = null;
        this._settings = null;
        this._format = null;
        this._clock = null;
        this._clockDisplay = null;
        this._lastLabel = null;
    }

    _syncSettings() {
        this._format = createPanelFormatter({
            showDate: this._settings.get_boolean('clock-show-date'),
            showWeekday: this._settings.get_boolean('clock-show-weekday'),
        });
        this._syncClockDisplay();
    }

    _syncClockDisplay() {
        const nextText = this._format(new Date());
        if (this._clockDisplay.text !== nextText) {
            this._lastLabel = nextText;
            this._clockDisplay.set_text(nextText);
        }
    }
}
