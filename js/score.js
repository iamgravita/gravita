// The shape of every song, measured from the recording (tools: score.py).
// e: energy, two values a second, 0 to z. drops: [second the bass comes back in, seconds of build before it, weight]
export const SCORE = {
  omnia: { e: '32111000000000000001123321001112359gouxxxxxxxwwwwwxxxxwwwwwvsojginsvwxxxxxxwwwxxxyyyyyyyxxxxxyyyyyyyyyyyxxxyyyyyyywsmgb99cipuxxxxxxxxxxxxxxxxxxxxxxxxxxyyyyyyyyyxxwwxxxxyyyywsniedccefggfecbbcdccba9999aa98755458dhkkllmlifdcdfgiijjjjjjhfedegjkkihgggggggffeeeedddcba9999abcdegilquxyyyyyxxyyyzzzzzzzzzzzyyyyyzzzzzzzzzzzyyzzzzzzyvqjd99chouxzzzzzzzzzzzzzzzzzzzzzyvqke9521', drops: [[17.9, 11, 1], [61.55, 3.4, 1], [136.9, 2, 0.97], [165.35, 2.9, 1]] },
  origin: { e: '0000012466654321100000137aba875422125agkmnoppqrsstuwxyyxwvvvvvvvuvwxxxxxxwvvvvuusqmkigec866ahpvwwvtssstuuwxyyyxvuuwxxvtstwyzzyxwvuuvvwxxyzzzzzzzzzzyyzzzzzyxxxxxxyyzzzzyyzzyyyyyyyyyyzzzzyyyyxxxxxxyyyyyyyyyzzzzzzzzyyxxxxxxwvutssrplhffilortvwwxyxxwwwwwwxxyxxwvuuuvvvvvwwwvvvvvvvvwwxxxwwvvvvvvvvvwwwxxxwwvvtsqommnqrqojd8421114agklkighkqvyzzyyxwvutspmjfeglqtsqolhd854', drops: [[46.45, 5.8, 1], [117.45, 2, 0.67], [165.6, 2, 1]] },
  descent: { e: '000000000149gkkf941125ahllhdccca8657afhfb9chnpnhb89eknkfa8afknooomjgea656agloonnmmmnmmmpqsssqmifdccddeegjmoolhgghhgfffgkorqniecdgjlmmlkllljgeegiihhhijkjfdefefiighmruuromnprsrokijmprsrpooprrrqppqssrqpprsuusrqsuvwuspooprsrpnnnopqpoopsvwvtqonnopppprtwxyxvtrsttsrrrrrsvxyyyxxwvwxxxxwwvvutsrssttuuuuvvwyyyyxxxxyyzzzzzzzzzzzzzzzzzzzzzzyxxxxxyyyzzzzzzyyxxwwwwxyyzzzzzzzzzxuqoonia4100000', drops: [[29.95, 2, 0.35], [80.75, 2, 0.35], [176.8, 2, 0.35]] },
  singularity: { e: 'a974210111248flooljhhggfdccfihd8434565336ckqsrommllmmmnoruvwutstsog857djje869glkf97agouxxxwxxxwuqmkmquuspoptwwurpqtvwussuxyxvsooqsuvvvwwvtrpprttsrqrtwxxwwwwwussstuvsmgcbdhmqsuwxxyyxxwvvutrrrsstvxxxxwvvvuutttuvwxwvtrqqrsstuvwwvtsssssssrrrtwyyxwwwwwvvwyzzzzyxvuvxyzzyxxwwvutssqnnrvyzzyxtnf83100', drops: [[21.3, 5.9, 0.7], [42.55, 2, 1], [85.2, 2, 0.58]] },
  aether: { e: '00001234310000000001258abba976agmpqpppqsuwwwutrqponljhfdb853236biqvxxwvvvvwvvuvwxxwvvusrrstvxyyyxwvvvvwwxyyyxwwwvusokgb6347dkqttqnlnqsqnlmquurnmosvwwvvwxxxwwwwxxxyyyyxwvvvwxwvtstuwxyxxxxxxxwwxxxwvvwwxxxwwwxyxwwwwxxwwvwxxyxxyyyyyxwwwxyyxxxxxyyxxxxxxxxxxxyxxxxwvtstvxyyxxxxxxyyyxxwwxxxxxyyyyyyyyyyxxwwwxyyyxxxxyyzzzzzyyyzzzyyyyyyyyyyyyyyyyyyyzzzzzzzyxwutrqomjgc85444445aiqwyywtolifc952100', drops: [[31.65, 6.8, 1], [45.95, 2, 0.35], [184.35, 8.5, 1]] },
  starlink: { e: '11100112211112345543333321111124ahotwxxwvvvvwwwvvuvwwxxxxyyxwvsniecbabbccbba99aaaabbbbbbbcdeeeeeeeeeffffeeeeeeeefffffeeegkptvxyyxxwwxxyyxwwxxyyxxxxxxyyyxxyyyyyxwxyyyyxxxxyyyyxwupjededb9bgntwyyzzzyyyyzzzzyyyxwvuqjb668bdca87778764322235799achnswyzzzzyyyzzzyyyyyzzzzyyzzyvrlhedddddddcccccccccdddefgghhgfeccdeffffffffffeeeffffggfdbcgmswyzzzzyyyzzyyyyyyzzzzzxuof83100', drops: [[16.4, 11, 1], [61.5, 2, 0.51], [93.55, 2, 0.81], [120.25, 11, 0.93], [165.1, 2, 0.84]] },
};
// what each world does with its song: light swells, stars come and go, the drop bends space, the build pulls you in
export const STYLE = {
  omnia: { light: 1.25, stars: .8, bend: .8, pull: .7 }, origin: { light: 1.0, stars: 1, bend: .7, pull: .6 }, descent: { light: .9, stars: 1, bend: .7, pull: 1.4 },
  singularity: { light: .9, stars: 1, bend: 1.5, pull: 1 }, aether: { light: 1.15, stars: 1, bend: .6, pull: .5 }, starlink: { light: 1.1, stars: .7, bend: .6, pull: .5 },
};
// every moment the beat lands again, large and small: [second, strength]. Each one sends a wave out of the cover.
export const PULSE = {
  omnia: [[17.9, 1.2], [32.65, .9], [61.55, 1.2], [136.9, 1.1], [165.35, 1.2]],
  origin: [[24.95, .85], [32.8, .8], [46.45, 1.2], [53.55, .85], [67.4, .85], [117.45, 1.1], [165.6, 1.2], [175.2, 1]],
  descent: [[11.45, .95], [21.1, .8], [29.95, .95], [37.85, .9], [50.8, .8], [60.15, .8], [80.75, .9], [122.85, .85], [176.8, 1.1]],
  singularity: [[7.15, 1.1], [21.3, 1.1], [28.4, .85], [42.55, 1.2], [58.15, .8], [65.25, .8], [74.6, .8], [85.2, 1.1], [95.65, .8], [110.1, .8], [118.8, .8], [138.5, .9]],
  aether: [[31.65, 1.2], [45.95, .9], [62.2, 1.2], [184.35, 1.2]],
  starlink: [[16.4, 1.2], [61.5, 1], [93.55, 1.1], [120.25, 1.2], [165.1, 1.1]],
};
