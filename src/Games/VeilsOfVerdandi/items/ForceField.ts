import {EquipmentType, PlayState, TargetType} from 'storyScript';
import {ClassType} from '../classType';
import description from './ForceField.html?raw';
import {Character, IGame, IItem, Item} from '../types';
import {Constants} from "src/Games/VeilsOfVerdandi/constants";

export function ForceField() {
    return Item({
        name: 'Force Field Spell',
        description: description,
        equipmentType: EquipmentType.Miscellaneous,
        speed: 5,
        recharge: 1,
        itemClass: ClassType.Wizard,
        canDrop: false,
        useInCombat: true,
        targetType: TargetType.AllyOrSelf,
        canUse(game, item) {
            return game.playState === PlayState.Combat;
        },
        canTarget(game: IGame, item: IItem, target: Character): boolean {
            return target.defenseBonus === 0;
        },
        use(game, character, item, target: Character) {
            game.logToCombatLog(`${character.name} casts Force Field on ${target.name}.`);
            target.defenseBonus = 1;
        },
        cues: {
            use: {
                sound: 'soundeffects/magic_shield.mp3',
                target: {
                    name: 'Force Field',
                    animation: {
                        sheet: 'items/forcefield_anim.png',
                        dimensions: 128,
                        iterations: 1
                    }
                }
            }
        }
    });
}