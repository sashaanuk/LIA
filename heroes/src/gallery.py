#!/usr/bin/env python3
"""Страница со всеми вариантами: python3 src/gallery.py (картинки лежат в img/N.webp)."""
import pathlib
O=pathlib.Path(__file__).parent.parent
A='https://www.awwwards.com/sites/'
V=[('Линза','Сфера LIA ходит за курсором по светлому экрану. Внутри неё другой цвет, а текст становится белым.','светлый кобальт, внутри красный, багровый, зелёный, синий','Lando Norris','lando-norris','курсор открывает второй слой'),
('Сутки','Время можно тянуть пальцем или мышкой. Меняются часы, цвет неба и переписка этого часа.','семь градиентов, у каждого часа свой','ERA Residence','era-residence','переключение дня и ночи'),
('Полосы','Экран разрезан на 11 полос. Та, что под курсором, раскрывается и показывает переписку.','все 11 градиентов сразу',None,None,None),
('Буквы','Белый лист, цвет живёт только внутри огромного заголовка и перетекает по буквам.','красный, оранжевый, синий, зелёный','Son Daven','son-daven','слово от края до края'),
('Планета','Из-за горизонта встаёт планета из градиента. Её можно крутить мышкой, цвета сменяются.','багровый, сияние, красный, песочный','Terminal Industries','terminal-industries','один предмет на горизонте и свет за ним'),
('Мозаика','Сетка с точками из брендбука, в клетках круги и дуги. Плитки поворачиваются и меняют цвет.','все 11 градиентов сразу','The Renaissance Edition','the-renaissance-edition','композиция из тонких линий и окружностей'),
('Поток','Вопросы гостей и ответы LIA летят навстречу из глубины, заголовок спокойно стоит в центре.','два зелёных и кобальт',None,None,None),
('Символы','Свет собран из переписок с лендинга, буква за буквой. Под курсором текст загорается.','красный, багровый, кобальт','Lama Lama','lama-lama-2','картинка из знаков')]
c=''
for i,(n,d,g,r,s,w) in enumerate(V,1):
    ref=f'По мотивам <a href="{A}{s}" target="_blank" rel="noopener">{r}</a>: {w}.' if r else 'Своя идея, без прямого примера.'
    c+=f'<article><a class="pic" href="{i}.html"><img src="img/{i}.webp" width="1200" height="713" alt="Вариант {i}, {n}"{" loading=lazy" if i>2 else ""}></a><h2><a href="{i}.html">{i}. {n}</a></h2><p>{d}</p><p class="s">Цвета: {g}. {ref}</p></article>\n'
(O/'index.html').write_text(f'''<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>LIA · 8 первых экранов</title><link rel="icon" href="favicon.svg"><link rel="stylesheet" href="base.css"><style>
main{{padding:clamp(28px,5vw,72px) var(--pad) 80px;max-width:1720px;margin:auto}}h1{{font-size:clamp(34px,5vw,76px)}}.i{{max-width:44em;margin:18px 0 clamp(32px,4vw,60px)}}
.g{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:clamp(36px,4vw,64px) clamp(20px,2.4vw,40px)}}
.pic{{display:block;border:1px solid #DFDFDF}}img{{display:block;width:100%;height:auto}}h2{{font-size:26px;font-weight:600;margin:16px 0 6px}}h2 a{{text-decoration:none}}h2 a:hover{{text-decoration:underline;text-underline-offset:5px}}article p{{max-width:38em}}.s{{font-size:15px;color:#5E5E5E;margin-top:6px}}
</style></head><body><main><h1>8 первых экранов</h1><p class="i">Все варианты живые: откройте, подвигайте курсором, на телефоне проведите пальцем. Тексты взяты с лендинга, цвета и шрифты из брендбука.</p><p class="i"><a href="planet.html">«Планета» в восьми цветах</a>: цвета переключаются кружками внизу.</p><div class="g">
{c}</div></main></body></html>''')
