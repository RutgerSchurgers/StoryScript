import { Enemy } from "../types";
import description from './Wolf.html?raw';
import {ClassType} from "../classType";

export function Wolf() {
    return Enemy({
        name: 'Wolf',
        hitpoints: 10,
        defence: 2,
        currency: 1,
        description: description,
        attacks: [{
            damage: '1d6',
            speed: 4,attackPriority: [
                [ClassType.Warrior, [1,2,3]],
                [ClassType.Rogue, [4,5,6]]
            ],
        }],
        cues: {
            attack: {
                animation: {
                    sheet: 'enemies/wolf_attack.png',
                    dimensions: 192,
                    iterations: 1
                },
                sound: 'SoundEffects/wolf_attack.mp3'
            },
            defeat: {
                animation: {
                    sheet: 'enemies/wolf_defeat.png',
                    dimensions: 192,
                    iterations: 1
                },
                sound: 'SoundEffects/wolf_defeat.mp3',
                imageAfter: 'enemies/wolf_defeated.png'
            }
        },
        activeDay: true
    });
}