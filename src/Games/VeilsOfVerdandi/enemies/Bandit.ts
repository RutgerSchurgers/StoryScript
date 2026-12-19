import {ClassType} from '../classType';
import {Enemy} from '../types';
import description from './Bandit.html?raw';

export function Bandit() {
    return Enemy({
        name: 'Bandit',
        description: description,
        hitpoints: 12,
        defence: 2,
        currency: 1,
        attacks: [
            {
                damage: '1d6',
                speed: 4,
                attackPriority: [
                    [ClassType.Rogue, [1, 2, 3, 4]],
                    [ClassType.Wizard, [5, 6]]
                ],
            }
        ],
        cues: {
            attack: {
                animation: {
                    sheet: 'enemies/bandit_attack.png',
                    dimensions: 192,
                    iterations: 1
                },
                sound: ''
            }
        },
        activeDay: true
    });
}