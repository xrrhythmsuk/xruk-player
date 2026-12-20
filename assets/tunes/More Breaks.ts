import {  repeat, stretch, crescendo } from "../../src/tuneHelper";
import sheet from "./more-breaks.pdf?no-inline"
export default {
    categories: ["breaks", "onesurdo", "easy", "medium", "tricky"],
    speed: 100,
    sheet,
    descriptionFilename: "more-breaks",
    video: undefined,
    patterns: {
        'Broccoli': {
            description: "*Fist over three fingers*",
            ls: "            X   ",
            ms: "@ls",
            hs: "@ls",
            re: "@ls",
            sn: "@ls",
            ta: "@ls",
            ag: "@ls",
            sh: "@ls"
        },
        'Boom Break': {
            description: "*Hands flying away from head*\nOften just signed as *Fist and other hand shows 1*",
            ls: 'X               ',
            ms: '@ls',
            hs: '@ls',
            re: '@ls',
            sn: '@ls',
            ta: '@ls',
            ag: '@ls',
            sh: '@ls'
        },
        'Capped Karla': {
            loop: true,
            description: "*Flat palm over Karla Break sign*",
            ls: 'XXXXXXXXXXXXXXXXX               ',
            ms: '@ls',
            hs: '@ls',
            re: '@ls',
            sn: '@ls',
            ta: 'X X X X X X X X X',
            ag: '@ta',
            sh: '@ls',
            volumeHack: crescendo(17)
        },
        'Flappy Mouth': {
            time: 3,
            description: "*Talking hand*",
            ls: 'X  XXXX     ',
            ms: '@ls',
            hs: '@ls',
            re: '@ls',
            sn: '@ls',
            ta: '@ls',
            ag: '@ls',
            sh: '@ls',
            ot: '         A  ',
            mnemonics: {
                ls: "I've got a big mouth",
                ot: "Hey!"
            }
        },
        'Conga': {
            loop: true,
            metronome: true,
            description: "*C with whole hand*\nAn alternate line for surdos",
            ls: "X     X X   X X X     X X   X X X   X   X   X   X   X   X   X   ",
            ms: "@ls",
            hs: "@ls",
            mnemonics: {  ls: "Py-thons like ki-ttens Py-thons like ki-ttens Ve-ry ta-sty Ve-ry ta-sty" }
        },
        'Little Cat': {
            loop: true,
            upbeat: 2,
            repeatUpbeat: true,
            metronome: true,
            description: "*Conga sign with air quotes in other hand*\nAn accompanying line usually used for backpack",
            re: "X X     X X X X X   X X X X   X   X X X X X   X                   ",
            ta: "@re",
            ag: "@re",
            sh: "@re",
            mnemonics: {  re: "Oh where has li-ttle cat gone Has lit-tle cat gone Where has li-ttle cat gone?" }
        },
        'Little Cat (Alt Repi)': {
            loop: true,
            metronome: true,
            description: "*Their special part*\nAlternate line for repis",
            re: "f   X X r r X X ",
            mnemonics: {  re: "Ugh, li-ttle cat's a go-ner" }
        },
        'Capped Karla (Little Cat)': {
            loop: true,
            metronome: true,
            description: "*Capped Karla with Little Cat part*\nSnare variation that incorporates the special repi line",
            re: 'XXXXXXXXXXXXXXXXf   X X r r X X ',
            sn: '@re',
            volumeHack: crescendo(17)
        },
        'Everybody Conga 2': {
            displayName: "e.g. everybody Conga/Little Cat",
            loop: true,
            upbeat: 2,
            repeatUpbeat: true,
            description: "*Conga sign with air quotes in other hand*\nExample combination of Conga and Little Cat",
            ls: "  X     X X   X X X     X X   X X X   X   X   X   X   X   X   X   ",
            ms: "@ls",
            hs: "@ls",
            re: "  f   X X r r X X f   X X r r X X f   X X r r X X f   X X r r X X ",
            sn: "  XXXXXXXXXXXXXXXXf   X X r r X X XXXXXXXXXXXXXXXXf   X X r r X X ",
            ta: "X X     X X X X X   X X X X   X   X X X X X   X                   ",
            ag: "@ta",
            sh: "@ta",
            volumeHack: {  sn: { 0: .2, 4: .4, 8: .7, 12: 1, 32: .2, 36: .4, 40: 0.7, 44: 1 } }
        },
        'Bunny Ears': {
            description: "*Arms forward over your head*\nOften used to speed up or slow down a band if the song doesn’t have a call break",
            ls: repeat(2, "                X X X X X  XX   ") + repeat(2, "        X X X   ") + "    X X     X X     XX XX X X   ",
            ms: "@ls",
            hs: "@ls",
            re: repeat(2, "X X X X X  XX                   ") + repeat(2, "XX XX           ") + "X X     X X     X X XX XX X X",
            sn: "@ls",
            ta: "@ls",
            ag: "@ls",
            sh: "@ls",
            mnemonics: {
                ls: repeat(2, "Yes we want some bu-nny ears ") + repeat(2, "Bu-nny ears ") + repeat(2, "Bu-nny ")
                    + "Stro-king our bu-nny ears",
                re: repeat(2, "Do you want some bu-nny ears? ") + repeat(2, "What do you want? ") + repeat(2, "Bu-nny ")
                    + "We like Stro-king our bu-nny ears"
            }
        },
        'Wolf Break': {
            description: "*Arms bite with fingers as teeth*",
            ls: 'X X   XXX X    XX X    XX X     X X   XXX X    XX X X X X       ',
            ms: '@ls',
            hs: '@ls',
            re: '    X       X       X       X       X       X  XX X X X X       ',
            sn: '@re',
            ta: '@re',
            ag: '@re',
            sh: '@re',
            ot: '                                                          E D   ',
            mnemonics: {
                ls: "Who's a of the Big Bad The Big Bad The Big Bad Who's a of the Big Bad No we're not scared at all",
                re: "fraid Wolf, Wolf, Wolf fraid Wolf No we're not scared at all",
                ot: "Ah woo"
            }
        },
        'Hardcore Break': {
            description: "*Double devil horns down*\nA great way to build up the hype!",
            ls: repeat(2, '              XXX             XXX             XXX       XXXXXXXX') + repeat(2, 'X X X X X X X XXX X X X X X X XXX X X X X X X XXX X X X XXXXXXXX'),
            ms: '@ls',
            hs: '@ls',
            re:            '              XXX             XXX             XXX       XXXXXXXX' + repeat(3, 'X X X X X X X XXX X X X X X X XXX X X X X X X XXX X X X XXXXXXXX'),
            sn: '@re',
            ta: '@re',
            ag: repeat(3, 'o o o o o o o ooo o o o o o o ooo o o o o o o ooo o o o oooooooo') +           'a a a a a a a aaa a a a a a a aaa a a a a a a aaa a a a aaaaaaaa',
            sh: '@re',
            mnemonics: {
                ls: repeat(2, "Here we go Here we go Here we go Rea-dy for it rea-dy here we ")
                    + repeat(2, "go . . . . . . Here we go . . . . . . Here we go . . . . . . Here we go . . . Rea-dy for it rea-dy here we "),
                re: "Here we go Here we go Here we go Rea-dy for it rea-dy here we "
                    + repeat(3, "go . . . . . . Here we go . . . . . . Here we go . . . . . . Here we go . . . Rea-dy for it rea-dy here we "),
                ag: ". . . . . . . Here we go . . . . . . Here we go . . . . . . Here we go . . . Rea-dy for it rea-dy here we "
                    + repeat(3, "go . . . . . . Here we go . . . . . . Here we go . . . . . . Here we go . . . Rea-dy for it rea-dy here we ")
            },
            volumeHack: {
                ls: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 },
                ms: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 },
                hs: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 },
                re: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 },
                sn: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 },
                ta: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 },
                sh: { 66: .3, 78: 1, 82: .3, 94: 1, 98: .3, 110: 1, 114: .3, 120: 1, 130: .6, 142: 1, 146: .6, 158: 1, 162: .6, 174: 1, 178: .6, 184: 1 }
            }
        }
    }
}
