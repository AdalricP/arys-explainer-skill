# arys-explainer-skill

Revision of Claude Artifacts for aesthetics & brevity

![An explainer page showing how explainer turns a question into one small page](assets/images/explainer.gif)

## Install

```bash
git clone https://github.com/AdalricP/arys-explainer-skill
mkdir -p ~/.claude/skills
cp -r arys-explainer-skill/skill ~/.claude/skills/explainer
```

## Why not use artifacts?

The initial idea behind artifacts is good however the way it's executed is horrible. The artifacts look bad, are often VERY different from each other, and many times have screwed up code or graphics.

Also they're so long and terribly written! With so much text! When doing a lot of work with swarms it's nigh impossible to read that crap. So I decided to build the explainer skill.

It uses a bunch of template interactives (+ a way to build interactives easily) to let you build stuff that's shorter, consistent and looks cleaner. It's just a better experience lmao

![Types of solids as a regular Claude artifact on the left and as an explainer on the right](assets/images/compare-solids.png)

## Examples

### Explainer #1

![An explainer page on single crystals and polycrystals and amorphous solids](assets/images/solids.png)

### Explainer #2

![An explainer page on the drone wiggle with the drone flying along its wave](assets/images/drone-wiggle.gif)

### Explainer #3

![An explainer page on binary search with the flowchart](assets/images/binary-search.png)
