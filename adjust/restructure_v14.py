"""Rebuild index.html to Sinnie's revised slide outline (4 Dec 2026, 25 slides) from the existing sections.
Reads the current index.html (backup in backup-v14-before-outline/), reorders and rewrites the sections, writes index.html."""
import re, sys
H = r'C:\Users\sinnie\OneDrive\Desktop\tdt-board\index.html'
h = open(H, encoding='utf-8').read()
head, rest = h.split('<!-- ===================== 1 The question ===================== -->', 1)
body, tail = rest.split('<!-- practice controls and the chapter bar -->', 1)
secs = {}
for m in re.finditer(r'<section class="slide[^"]*" id="(\w+)".*?</section>', body, re.S):
    secs[m.group(1)] = m.group(0)
assert len(secs) == 32, len(secs)

def P(s):
    return f'    <p class="stage">{s}</p>' if s.startswith('[') else f'    <p>{s}</p>'

def notes(html, sentences):
    return re.sub(r'<aside class="notes">.*?</aside>', '<aside class="notes">\n' + '\n'.join(P(s) for s in sentences) + '\n  </aside>', html, count=1, flags=re.S)

def attrs(html, **kw):
    for k, v in kw.items():
        k = k.replace('_', '-')
        html, n = re.subn(r'(<section[^>]*\sdata-%s=")[^"]*(")' % k, lambda m: m.group(1) + v + m.group(2), html, count=1)
        assert n == 1, k
    return html

def msg(html, new):
    html, n = re.subn(r'<p class="msg"[^>]*>.*?</p>', lambda m: re.sub(r'>.*', '>' + new + '</p>', m.group(0), count=1, flags=re.S), html, count=1, flags=re.S)
    assert n == 1, new
    return html

def rep(html, old, new):
    assert html.count(old) == 1, old[:60]
    return html.replace(old, new)

Q = 'The question'; PAIN = 'Pain points and background research'; PROP = 'The proposal'; DEMO = 'The toolkit now and demo'; THREE = 'What the toolkit can do · Three tower designs'; REFL = 'Reflection'
out = []

# 1 Title, opened with Rossi
s = secs['s01']
s = attrs(s, time='45', title='Tower Design Toolkit', chapter=Q)
s = rep(s, 'it is not a survey of any real place.</p></div>', 'it is not a survey of any real place. The quotation: Rossi, A. (1982). <cite>The Architecture of the City</cite> (D. Ghirardo and J. Ockman, trans.). MIT Press. First published 1966. p. 29.</p></div>')
s = notes(s, ['[Title. Introduce yourselves while the skyline grows.]',
              '“By architecture of the city we mean two different things: first, the city seen as a gigantic man-made object, a work of engineering and architecture that is large and complex and growing over time; second, certain more limited but still crucial aspects of the city, namely urban artifacts, which like the city itself are characterized by their own history and thus by their own form.”',
              'Rossi asks us to consider the city as a whole and the individual buildings and places that give it form.'])
out.append(s)

# 2 The research question
s = secs['s02']
s = attrs(s, time='30', title='How can we design a tower with the whole city in mind?', chapter=Q)
s = notes(s, ['How can we design a tower with the whole city in mind?',
              'From Queen Elizabeth Park, a decision about the height or position of one tower downtown can change a view shared across Vancouver.',
              'That larger question connects to the one that came out of Assignment 1: what would actually help someone design a tower in Downtown Vancouver?',
              'We explored both by developing the Tower Design Toolkit alongside a proposal called Vancouver Commons.'])
out.append(s)

# 3 Why is designing a tower so complex?
s = secs['s03']
s = attrs(s, time='30', title='Why is designing a tower so complex?', chapter=PAIN)
s = msg(s, 'Why is designing a tower <em>so complex</em>?')
s = notes(s, ['Density, height limits, protected views, shadows, the building code and financial feasibility can all shape an early design decision.',
              'Each comes with its own document, and their requirements meet in the same design.',
              'Because that information is spread across documents and software, gathering it can take longer than making the design change itself.'])
out.append(s)

# 4 Why does one design need several tools?
s = secs['s04']
s = attrs(s, time='25', title='Why does one design need several tools?', chapter=PAIN)
s = msg(s, 'Why does one design need <em>several tools</em>?')
s = rep(s, 'Our own working process in Assignment 1; the three windows are screenshots of our tools.', 'Our Assignment 1 prototypes (ARCH 540, fall 2026) and our own working process; the three windows are screenshots of our tools. Study tools for early design: they do not check compliance or prove feasibility.')
s = notes(s, ['Our Assignment 1 prototypes show why different questions call for different tools.',
              'The Downtown Massing Tool explored building form, code and zoning; Vista focused on protected views and urban context; the Program Value Visualizer explored financial feasibility.',
              'The same tower had to be entered in each of them, and every revision carried across the copies before the results could be compared.'])
out.append(s)

# 5 How one revision creates repeated work
s = secs['s07']
s = attrs(s, time='35', title='How one revision creates repeated work', chapter=PAIN)
s = msg(s, '<em>One revision</em>, ten steps, and <em>seven places</em> work repeats.')
s = notes(s, ['The workflow we studied runs through ten steps from the brief to a City decision, with seven places where work is repeated or information can lose its meaning.',
              'Take a daylight study: the designer exports the tower for analysis, receives a result that calls for a change, revises the original model and prepares it for analysis again.',
              'Each time the geometry passes between tools, the reason for the change has to travel with it, and that is where meaning gets lost.'])
out.append(s)

# 6 Where existing tools help and where they stop
s = secs['s08']
s = attrs(s, time='25', title='Where existing tools help and where they stop', chapter=PAIN)
s = msg(s, 'Where existing tools <em>help</em>, and where they <em>stop</em>.')
s = notes(s, ['[Point to the existing tools. Name each tool, what it helps the team do, and where its role ends.]',
              'Forma, Grasshopper and TestFit each cover particular steps of that process.',
              'What the team carries from one tool to the next is the model, its results and the reasons behind them, and at the City enquiry all of that still has to be assembled and explained by hand.',
              'The City reviews that material and makes its decision.'])
out.append(s)

# 7 What the toolkit checks and what people decide
s = secs['s09']
s = attrs(s, time='30', title='What the toolkit checks and what people decide', chapter=PAIN)
s = msg(s, 'The toolkit <em>checks</em>; people <em>decide</em>.')
s = notes(s, ['Two lessons from the prototypes shaped these roles: every number needs a reliable source, and every output needs verification, including when AI helped write the code, so in the proposed workflow code runs the calculations and checks.',
              'AI helps interpret requests and explain results.',
              'Designers decide how to respond, and every result shows the sources, assumptions and limitations behind it.'])
out.append(s)

# 8 An open-source toolkit built around a shared model
s = secs['s10']
s = attrs(s, time='30', title='An open-source toolkit built around a shared model', chapter=PROP)
s = rep(s, '<p>We connect the tools through <em>one shared tower model</em>.</p>', '<p>An open-source toolkit built around <em>one shared model</em>.</p>')
s = notes(s, ['Tools that operate independently leave the designer to carry results between them, so we proposed a shared tower model that connects the design functions and ties each result to the version it describes.',
              'The team can return to that version and see which part of the design a result refers to.',
              'Open source is central to the proposal: teams can adapt the tools to their own practice and share what they develop.'])
out.append(s)

# 9 A workflow designers can put together and revisit
s = secs['s11']
s = attrs(s, time='25', title='A workflow designers can put together and revisit', chapter=PROP)
s = msg(s, 'A workflow designers can <em>put together</em> and revisit.')
s = notes(s, ['Around the shared model, designers choose the analyses that suit the project and the stage they are at.',
              'One team might start with the tower’s form and add sunlight and view studies; another might begin with financial feasibility.',
              'Both can return to an earlier decision as they learn more.'])
out.append(s)

# 10 Bringing analysis into early design
s = secs['s12']
s = attrs(s, time='15', title='Bringing analysis into early design', chapter=PROP)
s = msg(s, 'An earlier result leaves time to <em>try another option</em>.')
s = notes(s, ['In the conventional workflow the analysis arrives after the model has been built, exported and sent away, when the form is already hard to change.',
              'In the loop, the result reaches the designer while the form is still easy to change, which leaves time to try another option.'])
out.append(s)

# 11 How the open-source library grows
s = secs['s13']
s = attrs(s, time='30', title='How the open-source library grows', chapter=PROP)
s = msg(s, 'How the <em>open-source library</em> grows.')
s = notes(s, ['Each tool is a skill with an input and an output: the skyline-view skill takes a tower model and a viewpoint and shows how the proposal appears from that location.',
              'A team copies a skill and runs it on its own machine, with its own model.',
              'A structural engineer, for example, could adapt an existing check to their own practice, or contribute a new analysis tool that other teams can use.'])
out.append(s)

# 12 Whose knowledge can shape the toolkit?
s = secs['s26']
s = attrs(s, time='35', title='Whose knowledge can shape the toolkit?', chapter=PROP)
s = msg(s, 'Whose knowledge can <em>shape the toolkit</em>?')
s = notes(s, ['Whose knowledge can shape the toolkit?',
              'A resident brings knowledge of how a place is used.',
              'A designer can document what changed and why.',
              'A specialist can help translate an observation into a check.',
              'The fourth perspective asks what all of them could learn by testing their ideas on the same model.'])
out.append(s)

# 13 Vancouver data already in the toolkit
s = secs['s16']
s = attrs(s, time='25', title='Vancouver data already in the toolkit', chapter=DEMO)
s = msg(s, '<em>Eleven layers</em> of Vancouver data already sit under every site.')
s = notes(s, ['Eleven layers of City of Vancouver data already sit under every site.',
              'Protected views, surrounding building heights, public space, and sun and shadow are information a designer can study alongside the tower.'])
out.append(s)

# 14 Recorded demo · Setting up the workflow (the Board 1 screen)
s = secs['s14']
s = attrs(s, time='30', title='Recorded demo · Setting up the workflow', chapter=DEMO)
s = msg(s, 'Recorded demo · <em>Setting up the workflow</em>.')
s = notes(s, ['The workflow is on the left, the shared model in the centre and the saved versions on the right.',
              'A designer arranges nodes around the questions they want to investigate, and each node reads the model in the centre.',
              'Every result is saved against the version it describes, so a step can be revisited later.',
              '[Play the recording: arranging the nodes.]'])
out.append(s)

# 15–19 Recorded demo pages (new): the toolkit screenshot stands in until the recordings are made
DEMO_STEPS = ['Setting up the workflow', 'Choosing a starting model', 'Adding a tool for a specific question', 'Revising the tower in response to a result', 'Comparing and communicating the revision', 'Exporting files for further design work']
def demo_page(n, sid, msg_html, sentences, src):
    steps = ''.join(f'<li{" data-focus=%s" % ('"' + ' '.join(str(i) for i in range(1, len(sentences) + 1)) + '"') if i == n else ""}><b>{i}</b><span>{t}</span></li>' for i, t in enumerate(DEMO_STEPS, 1))
    body = (f'<section class="slide" id="{sid}" data-time="30" data-who="Ruijie" data-title="Recorded demo · {DEMO_STEPS[n - 1]}" data-chapter="{DEMO}">\n'
            f'  <div class="art">\n    <ol class="demo" style="grid-template-columns: repeat(6, minmax(0, 1fr)); padding: 0; inset: 34px 0 auto 0; gap: 2vw">{steps}</ol>\n'
            f'    <div class="screen" style="inset: 24vh 0 0"><div class="frame" style="--ar: 16 / 9"><img src="images/tb-interface.jpg" alt="The Tower Design Toolkit: a node graph on the left runs checks on the massing shown in the middle, with the results listed beside it."><div class="part lit" style="left: 0; width: 100%; top: 0; bottom: auto; height: auto; border: 0"><b>Recording to be added: {DEMO_STEPS[n - 1].lower()}</b></div></div></div>\n  </div>\n'
            f'  <div class="foot"><p class="msg">{msg_html}</p><p class="src">{src}</p></div>\n  <aside class="notes">\n' + '\n'.join(P(x) for x in sentences) + '\n  </aside>\n</section>')
    return body
SRC_DEMO = 'A recorded demo of the Tower Design Toolkit (to be recorded); until then the frame shows the toolkit’s interface as on our toolbench site. The toolkit is a study tool for early design: it does not determine compliance.'
out.append(demo_page(2, 'd2', 'Recorded demo · <em>Choosing a starting model</em>.',
    ['A designer can import a Rhino model, work through live sync with Rhino, or start inside the toolkit.',
     'Starting inside, the choices are an empty lot, a building typology, or a case study.',
     '[Play the recording: the import and live-sync options, then the three starting points.]'], SRC_DEMO + ' Starting options as implemented in the toolkit by Ruijie Liu.'))
out.append(demo_page(3, 'd3', 'Recorded demo · <em>Adding a tool</em> for a specific question.',
    ['To answer a specific question, the designer creates a node.',
     'The node reads what it needs from the shared model, runs its check, and shows the result beside the model.',
     '[Play the recording: create the node and run it on the starting model.]'], SRC_DEMO))
out.append(demo_page(4, 'd4', 'Recorded demo · <em>Revising the tower</em> in response to a result.',
    ['The first result suggests a change to the massing.',
     'When the designer changes the massing, the tower and the analysis update together.',
     '[Play the recording: adjust the massing and watch the result update.]'], SRC_DEMO))
out.append(demo_page(5, 'd5', 'Recorded demo · <em>Comparing and communicating</em> the revision.',
    ['With the two versions side by side, we can identify the change that matters to the design.',
     'A presentation drawing then communicates that finding to someone reviewing the proposal.',
     '[Play the recording: the two versions side by side, then the presentation drawing.]'], SRC_DEMO))
out.append(demo_page(6, 'd6', 'Recorded demo · <em>Exporting files</em> for further design work.',
    ['The site or massing model and a drawing set can be exported for editing in other software.',
     '[Play the recording: the export controls, then the exported model and drawing set.]'], SRC_DEMO))

# 20 How the design options developed
s = secs['s18']
s = attrs(s, time='15', title='How the design options developed', chapter=THREE)
s = msg(s, 'How the design options developed: <em>140 towers</em> from one block.')
s = notes(s, ['The iteration matrix traces how different starting questions led to three proposals for the same site.',
              'Six massing languages, each crossing two variables from the same block, gave us 140 towers to choose from.'])
out.append(s)

# 21 Three towers, three design priorities
s = secs['s19']
s = attrs(s, time='35', title='Three towers, three design priorities', chapter=THREE)
s = msg(s, 'Three towers, <em>three design priorities</em>.')
s = rep(s, '<figure class="plate" style="--mh: 46vh"><img src="images/b2-a-tower.png"', '<figure class="plate" data-focus="1" style="--mh: 46vh"><img src="images/b2-a-tower.png"')
s = rep(s, '<figure class="plate" style="--mh: 46vh"><img src="images/b2-b-tower.png"', '<figure class="plate" data-focus="2" style="--mh: 46vh"><img src="images/b2-b-tower.png"')
s = rep(s, '<figure class="plate" style="--mh: 46vh"><img src="images/b2-c-tower.png"', '<figure class="plate" data-focus="3" style="--mh: 46vh"><img src="images/b2-c-tower.png"')
s = notes(s, ['Views and green space shaped Vancouver Commons: its floors rotate as the tower rises to frame views across the city and harbour, and a planted ribbon climbs from the street to the roof garden.',
              'Sunlight and wind informed The City’s Cairn: the form steps back and changes width at different heights, and the wind study compares conditions at the terraces.',
              'Retaining The Bay as a public market hall guided Build From What Remains, with the main tower on the empty plot and its own core.'])
out.append(s)

# 22 Different design questions, different tools
s = secs['s23']
s = attrs(s, time='25', title='Different design questions, different tools', chapter=THREE)
s = msg(s, 'Different design questions, <em>different tools</em>.')
s = notes(s, ['All three proposals drew on the same library of 41 tools, and each choice follows the information the designer needed at that point in the project.',
              'Vancouver Commons used tools for the skyline and the public rooms within the tower.',
              'The City’s Cairn used sun and wind studies to develop its form.',
              'Build From What Remains used site and height studies alongside structural and material tools to work with what was already there.'])
out.append(s)

# 23 What the checks reveal at street level
s = secs['s24']
s = attrs(s, time='30', title='What the checks reveal at street level', chapter=THREE)
s = msg(s, 'What the checks reveal <em>at street level</em>.')
out.append(s)

# 24 Vancouver Commons at street level
s = secs['s25']
s = attrs(s, time='30', title='Vancouver Commons at street level', chapter=THREE)
s = notes(s, ['The plan and section connect the priority for green space to a specific design decision.',
              'The space we call the Clearing is a grove beside the tower.',
              'Seen from the street, the grove is what the priority looks like.',
              'The basement stops short of the Clearing, leaving deep soil for the trees, which decides where people can spend time at street level and how the building is organized below ground.'])
out.append(s)

# 25 How could the toolkit support planning research?
s = secs['s28']
s = attrs(s, time='65', title='How could the toolkit support planning research?', chapter=REFL)
s = msg(s, 'How could the toolkit support <em>planning research</em>?')
s = notes(s, ['We returned to Queen Elizabeth Park for one final comparison.',
              'What would Vancouver look like without its view cones?',
              'A view cone protects a public sightline by limiting building heights along it.',
              'On one site that limit shapes a proposal; followed across several blocks, it shapes a stretch of the skyline.',
              'In this study we compare the two scenarios from the same viewpoint.',
              'A planning rule like this can be represented as a node, so researchers could explore its effects on building heights and public views across several sites.',
              'We began by asking how to design a tower with the whole city in mind.',
              'Looking back from the park, the question works in both directions.',
              'The city’s rules and public spaces shape the choices we make about a tower, and those choices, repeated across many sites, shape the city we see.'])
out.append(s)

# kept after the outline: next steps, the ask, sources
out.append(secs['s29']); out.append(secs['s30'])
s = secs['s31']
s = rep(s, 'Pages 7, 8, 9, 11, 12 and 13 show the diagrams from our site', 'Pages 5, 6, 7, 9, 10 and 11 show the diagrams from our site')
s = rep(s, 'The toolkit interface on page 10 is', 'The toolkit interface on page 8 and in the demo frames is')
out.append(s)

new = head + '<!-- ===================== pages, in the order of Sinnie\'s revised outline (4 Dec 2026) ===================== -->\n' + '\n\n'.join(out) + '\n\n<!-- practice controls and the chapter bar -->' + tail
open(H, 'w', encoding='utf-8', newline='').write(new)
print('pages', len(out), 'dropped', sorted(set(secs) - {k for k in secs if any(f'id="{k}"' in o for o in out)}))
