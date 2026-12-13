import {TargetType} from 'storyScript';
import {ClassType} from '../classType';
import description from './LongSword.html?raw';
import {Constants} from '../constants';
import {Item} from '../types';

export function LongSword() {
    return Item({
        name: 'Long Sword',
        description: description,
        speed: 4,
        damage: '1D6',
        equipmentType: Constants.PrimaryWeapon,
        targetType: TargetType.Enemy,
        attackText: '{0} swings the Long Sword',
        itemClass: ClassType.Warrior,
        cues: {
            attack: {
                target: {
                    name: 'Long Sword',
                    image: 'items/longsword.png',
                },
                sound: 'SoundEffects/long_sword.mp3'
            }
        }
    });
}