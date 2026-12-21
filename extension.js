import Gio from 'gi://Gio';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {buildPanelLabel} from './fuzzyTime.js';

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
            for (const [object, signal] of [
                [this._clock, 'notify::clock'],
                [this._settings, 'changed::clock-show-date'],
                [this._settings, 'changed::clock-show-weekday'],
            ]) {
                const id = object.connect(signal, () => this._syncClockDisplay());
                this._signalHandles.push([object, id]);
            }

            this._syncClockDisplay();
        } catch (error) {
            this.disable();
            throw error;
        }
    }

    disable() {
        for (const [object, id] of this._signalHandles ?? [])
            object.disconnect(id);

        const display = this._clockDisplay;
        const clock = this._clock;
        const lastLabel = this._lastLabel;
        this._signalHandles = null;
        this._settings = null;
        this._clock = null;
        this._clockDisplay = null;
        this._lastLabel = null;

        if (display && display.text === lastLabel)
            display.set_text(clock.clock);
    }

    _syncClockDisplay() {
        const nextText = buildPanelLabel(new Date(), {
            showDate: this._settings.get_boolean('clock-show-date'),
            showWeekday: this._settings.get_boolean('clock-show-weekday'),
        });

        if (this._clockDisplay.text !== nextText) {
            this._lastLabel = nextText;
            this._clockDisplay.set_text(nextText);
        }
    }
}
