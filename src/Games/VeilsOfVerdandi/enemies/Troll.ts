import {Enemy} from "../types";
import {ClassType} from "../classType";
import {Constants} from "src/Games/VeilsOfVerdandi/constants";
import description from './Troll.html?raw';

export function Troll() {
    return Enemy({
        name: 'Troll',
        description: description,
        cues: {
            attack: {
                animation: {
                    sheet: 'enemies/troll_attack.png',
                    height: 192,
                    width: 192,
                    steps: 9,
                    iterations: 1
                },
                sound: 'SoundEffects/bear_attack.mp3'
            },
            defeat: {
                sound: 'SoundEffects/bear_defeat.mp3',
                image: 'enemies/troll_defeated.png'
            }
        },
        hitpoints: 35,
        defence: 1,
        currency: 15,
        attacks: [
            {
                damage: '2d6',
                speed: 8,
                attackPriority: [
                    [ClassType.Warrior, [1, 2, 3, 4]],
                    [ClassType.Rogue, [5, 6]]
                ]
            }
        ]
    });
}