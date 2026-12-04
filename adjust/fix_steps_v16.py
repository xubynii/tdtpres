"""v16 (4 Dec 2026): line every page's focus numbers up with its sentences (sentence 0 lights nothing),
and put the survey columns on the step that exists. Sinnie: "some of the animation order is weird,
it doesn't show up in order or only works on one thing"."""
H = r'C:\Users\sinnie\OneDrive\Desktop\tdt-board\index.html'
h = open(H, encoding='utf-8').read()
def rep(old, new, n=1):
    global h
    assert h.count(old) == n, (h.count(old), old[:70])
    h = h.replace(old, new)

# s03, s04: the survey column is the fourth sentence (index 3)
rep('<div class="nums survey" data-enter="4" data-focus="4"><i>Our workflow survey, 7 designers</i><div><b>7 of 7</b>',
    '<div class="nums survey" data-enter="3" data-focus="3"><i>Our workflow survey, 7 designers</i><div><b>7 of 7</b>')
rep('<div class="nums survey" data-enter="4" data-focus="4"><i>Our workflow survey, 7 designers</i><div><b>9</b>',
    '<div class="nums survey" data-enter="3" data-focus="3"><i>Our workflow survey, 7 designers</i><div><b>9</b>')
# s07: an opening sentence, so the steps and lanes light on the sentence that names them (survey stays on 4)
rep('    <p>The workflow we studied runs through ten steps from the brief to a City decision, with seven places where work is repeated or information can lose its meaning.</p>',
    '    <p>This is the workflow as we found it, from the brief to the City’s decision.</p>\n    <p>It runs through ten steps, with seven places where work is repeated or information can lose its meaning.</p>')
# s09: opener, so code / AI / designer light in turn
rep('    <p>Two lessons from the prototypes shaped these roles: every number needs a reliable source, and every output needs verification, including when AI helped write the code, so in the proposed workflow code runs the calculations and checks.</p>',
    '    <p>Who does what in the proposed workflow.</p>\n    <p>Two lessons from the prototypes shaped these roles: every number needs a reliable source, and every output needs verification, including when AI helped write the code, so in the proposed workflow code runs the calculations and checks.</p>')
# s13: opener, so copy / run / contribute light in turn
rep('    <p>Each tool is a skill with an input and an output: the skyline-view skill takes a tower model and a viewpoint and shows how the proposal appears from that location.</p>',
    '    <p>The library grows as teams use it.</p>\n    <p>Each tool is a skill with an input and an output: the skyline-view skill takes a tower model and a viewpoint and shows how the proposal appears from that location.</p>')
# s26: one voice per sentence
rep('<figure class="voice" data-focus="1 2"><blockquote class="bubble"><b>A resident</b>', '<figure class="voice" data-focus="1"><blockquote class="bubble"><b>A resident</b>')
rep('<figure class="voice" data-focus="1 3"><blockquote class="bubble"><b>A designer</b>', '<figure class="voice" data-focus="2"><blockquote class="bubble"><b>A designer</b>')
rep('<figure class="voice" data-focus="1 4"><blockquote class="bubble"><b>A specialist</b>', '<figure class="voice" data-focus="3"><blockquote class="bubble"><b>A specialist</b>')
rep('<figure class="voice" data-focus="1 5"><blockquote class="bubble"><b>Everyone</b>', '<figure class="voice" data-focus="4"><blockquote class="bubble"><b>Everyone</b>')
# s16: the one spoken step lights all three plates
rep('<figure class="plate" data-focus="1 2" data-hand="2:70 60"><img src="images/b4-layers-1.png"', '<figure class="plate" data-focus="1" data-hand="1:70 60"><img src="images/b4-layers-1.png"')
# s19: opener, so A / B / C light with their sentences
rep('    <p>Views and green space shaped Vancouver Commons:', '    <p>Three towers came from the same site and the same library.</p>\n    <p>Views and green space shaped Vancouver Commons:')
# s23: opener, so the whole library lights first, then each design’s tools
rep('    <p>All three proposals drew on the same library of 41 tools,', '    <p>The same library served all three designs.</p>\n    <p>All three proposals drew on the same library of 41 tools,')
# s25: plan, then the street view, then the section (with the plan)
rep('<figure class="plate" data-focus="3" style="--mh: 56vh"><img src="images/b3-render.png"', '<figure class="plate" data-focus="2" style="--mh: 56vh"><img src="images/b3-render.png"')
rep('<figure class="plate bare" data-focus="1 4" data-hand="1:34 50;4:60 96"><img src="images/b3-siteplan.jpg"', '<figure class="plate bare" data-focus="1 3" data-hand="1:34 50;3:60 96"><img src="images/b3-siteplan.jpg"')
rep('<figure class="plate" data-focus="2 4" data-hand="2:18 78;4:no" style="--mh: 52vh"><img src="images/b3-section.png"', '<figure class="plate" data-focus="3" data-hand="3:18 78" style="--mh: 52vh"><img src="images/b3-section.png"')
open(H, 'w', encoding='utf-8', newline='').write(h)
print('ok')
