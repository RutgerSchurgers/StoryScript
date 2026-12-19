import {Character, Enemy, IEnemy, IGame} from "../types";
import {ClassType} from "../classType";
import {damageSpecial} from "../combatRules";
import description from './DarkDryad.html?raw';

export function DarkDryad() {
    return Enemy({
        name: 'The Dark Dryad',
        description: description,
        hitpoints: 20,
        defence: 4,
        currency: 15,
        attacks: [
            {
                damage: '1d6',
                isMagic: true,
                damageSpecial: (game: IGame, enemy: IEnemy, character: Character) => damageSpecial(game, enemy, character, 'frozen'),
                speed: 7,
                attackPriority: [
                    [ClassType.Wizard, [1, 2, 3, 4]],
                    [ClassType.Warrior, [5, 6]]
                ]
            }
        ],
        cues: {
            attack: {
                animation: {
                    sheet: 'enemies/darkdryad_attack.png',
                    dimensions: 192,
                    iterations: 1
                },
                sound: 'soundeffects/darkdryad_attack.mp3'
            }
        },
    });
}