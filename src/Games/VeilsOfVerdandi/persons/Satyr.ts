import { Person } from '../types';
import description from './Satyr.html?raw';
import {ClassType} from "../classType";

export function Satyr() {
	return Person({
		name: 'Satyr',
		description: description,
		hitpoints: 15,
		defence: 3,
		currency: 10,
		canAttack: false,
		activeDay: true,
		attacks: [
			{
				damage: '1d4+1',
				speed: 3,
				attackPriority: [
					[ClassType.Rogue, [1,2,3,4]],
					[ClassType.Wizard, [5,6]]
				],
			}
		],
		cues: {
			stopped: {
				animation: {
					sheet: 'enemies/satyr_stopped.png',
					dimensions: 192,
					iterations: 1
				},
				imageAfter: 'enemies/satyr_angry.png'
			},
			attack: {
				animation: {
					sheet: 'enemies/satyr_attack.png',
					dimensions: 192,
					iterations: 1
				},
				sound: ''
			}
		},
	});
}