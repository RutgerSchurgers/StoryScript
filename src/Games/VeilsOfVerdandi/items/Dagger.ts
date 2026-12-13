import {TargetType} from 'storyScript';
import {ClassType} from '../classType';
import description from './Dagger.html?raw';
import {Constants} from '../constants';
import {Item} from '../types';
import {IGroupableItem} from "../interfaces/item";
import {SilverDagger} from "./SilverDagger";

export function Dagger() {
    return <IGroupableItem>Item(<IGroupableItem>{
        name: 'Dagger',
        description: description,
        damage: '1d4',
        speed: 3,
        equipmentType: [Constants.PrimaryWeapon, Constants.SecondaryWeapon],
        attackText: '{0} thrusts the Dagger',
        itemClass: [ClassType.Rogue, ClassType.Warrior],
        targetType: TargetType.Enemy,
        isGroupable: true,
        groupName: 'Double Daggers',
        groupTypes: [SilverDagger],
        maxSize: 2,
        cues: {
            attack: {
                target: {
                    name: 'Dagger',
                    image: 'items/dagger.png',
                },
                sound: 'SoundEffects/long_sword.mp3'
            }
        }
    });
}