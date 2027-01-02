# В такт

Танцевальная игра для браузера: 14 танцев в пяти категориях музыки, три уровня сложности, один или два игрока перед одной камерой.

## Запуск

Нужен Node.js 22 или новее.

    npm install
    npm run dev

Откройте адрес из консоли (обычно http://localhost:5173) в Chrome или Edge. Камера работает только на `localhost` или по HTTPS.
`npm run build` собирает готовую игру в `dist`, `npm test` проверяет подсчёт очков.

## С телефона на телевизор

1. Включите повтор экрана на телевизор и поставьте телефон горизонтально под ним, задней камерой к игрокам.
2. Выберите «Задней, на телевизор». В первый раз игра предложит сверить звук с картинкой: телевизоры показывают их с разным опозданием.
3. «Широкий угол» в расстановке включает сверхширокую камеру, если браузер её даёт, и запоминает выбор. «Другая камера» перебирает все камеры по очереди.

Калибровка учитывает общую задержку до 1,6 секунды. На телефоне сразу берётся лёгкая модель. Перед стартом распознавание проверяет себя на картинке `public/models/selftest.jpg`, а если ошибается или не успевает, переходит на следующий вариант (`LADDER` в `src/pose/camera.ts`).

## Движения

Основа взята из списка на https://danceclubajax.ru/hip-hopelements: 16 начальных движений («Наш двор» проходит их все) и ещё 32 из других разделов этой страницы.
У многих движений там только видео. Их позы поставлены по текстовым урокам на других сайтах или по названию, поэтому могут отличаться от видео. Руки не заводятся за спину, а корпус поворачивается не больше чем на 35 градусов: остального камера не разглядит.

Каждое движение идёт два раза подряд (`REPEATS` в `src/dance/choreo.ts`), потом начинается следующее. На лёгком уровне повторы вдвое спокойнее, на сложном часть движений идёт вдвое быстрее.

Шаги, махи и удары идут и вбок, и вперёд с назад. Когда движение уходит в глубину, камера на экране плавно отъезжает вбок на 30 градусов, силуэты в ленте поворачиваются вместе с ней (`src/view/angle.ts`). Телефон при этом стоит на месте.

## Как считаются очки

- Танцор и игрок сводятся к десяти направлениям частей тела в пространстве: вбок, вверх и к камере. Рост, расстояние до камеры и место в кадре не влияют.
- Наклон к камере берётся из того, насколько рука или нога кажется короче обычного, а сторона (к камере или от неё) из 3D-точек модели. У рук сторона не учитывается: модель её путает. В глубине камера ошибается сильнее, поэтому там допуск больше (`DEEPER` в `src/score/rules.ts`).
- Оценка ставится за каждый такт. Для него ищется сдвиг во времени, при котором игрок лучше всего совпадает с танцором. Совпадение даёт точность (60%), величина сдвига даёт такт (40%).
- Строгость зависит от уровня (`src/score/rules.ts`). На среднем до 70 мс считается точным попаданием, от 350 мс очков за такт нет.
- Серия растёт от движений с оценкой 72 и выше. Оценка от 50 её сохраняет, ниже обрывает. С третьего движения подряд добавляется по 10 очков, с шестого по 20, с десятого по 30.
- Стоять на месте или уйти из кадра невыгодно: это почти не даёт очков.
- Калибровка измеряет общую задержку камеры, звука и распознавания и вычитает её у обоих игроков.
- Побеждает тот, у кого больше очков. Разница меньше 1% от наибольшей возможной суммы считается ничьей.

## Категории музыки

Над списком танцев стоят категории: хип-хоп, фанк и диско, хаус и электро, поп, латино. Игра запоминает выбранную, а жест «следующий» листает танцы внутри неё. Порядок и названия лежат в `GENRES` в `src/dance/songs.ts`.

## Рекорды и жесты

На каждый танец и уровень хранятся десять лучших результатов. Имена правятся прямо на экране итогов. Таблица лежит в браузере, а если игра открыта внутри Claude, ещё и в личном хранилище страницы.
После танца к телефону можно не подходить: обе руки вверх на 2 секунды повторяют танец, руки в стороны включают следующий.

## Как добавить танец

1. Движения лежат в `src/dance/lesson.ts`: это позы по долям такта. У позы есть манера прихода: `swing` мягко, `hit` резко с отдачей, `flow` без остановок, `hop` прыжком.
   Слишком быстрые для темпа позы отбросит `build` в `choreo.ts`, а тест назовёт такие движения.
2. В `src/dance/songs.ts` добавьте песню: категорию музыки (`GENRES`), темп, цвета, манеру качаться (`GROOVES`), программу для среднего и сложного уровня. `again` повторяет движение дважды, `quick` делает то же вдвое быстрее. Лёгкий уровень получается из среднего сам.
3. Музыка бывает двух видов. Записанный трек: добавьте его в `CUTS` в `tools/cut.mjs` (темп и секунда, где стоит «раз» первого такта), запустите `node tools/cut.mjs папка-с-треками`, а в песне укажите файл, автора, источник и лицензию.
   Своя пьеса: напишите аранжировку в `src/audio/music.ts`, инструменты берите из `synth.ts`. Новая часть музыки начинается каждые четыре такта. Такая пьеса нужна и танцу с треком: она играет, если файл не загрузился. Если своей нет, берётся пьеса категории (`SPARE`).
4. `node tools/film.mjs кадры.jpg '["KICK","REEBOK"]'` покажет движения по кадрам на танцоре.
5. `npm test` проверит, что точный игрок получает на новом танце максимум, а стоящий на месте почти ничего, и что каждое движение повторяется ровно два раза.
6. `node tools/video.mjs файл.mp4 hood medium` запишет танец в видео.

## Где что лежит

- `src/dance` скелет, движения, танцы и песни.
- `public/music` отрезки записанных треков. `src/audio` их загрузка, музыка, которая синтезируется перед танцем, и часы песни.
- `src/pose` камера и распознавание (MediaPipe Pose Landmarker, свой поток на каждого игрока).
- `src/score` подсчёт очков, серии и калибровка.
- `src/records.ts` таблица рекордов.
- `src/view` танцоры, сцена, лента движений, конфетти. `src/game.ts` ход игры.
- `src/device.ts` телефон: экран не гаснет, звук не глушится беззвучным режимом.
- `tools` проверки с нарисованными игроками вместо живых. Им нужен `npm run dev` на порту 5199.

## Чужое в проекте

Three.js (MIT), MediaPipe Tasks Vision 0.10.21 и модели Pose Landmarker (Apache 2.0), шрифты Dela Gothic One и Onest (SIL OFL).
Версия MediaPipe закреплена намеренно: в версии 1.5.0 библиотека отправляет в Google статистику использования, в 0.10.21 такого адреса нет.

Музыка по лицензии Creative Commons Attribution (одна песня CC0): автора обязательно называть, в игре подпись стоит на экране выбора танца. Из треков взяты отрезки, выровнена громкость, добавлен счёт в начале, в The Architect приглушено одно ругательство.

- «Наш двор»: [Griphop](https://incompetech.com/music/royalty-free/), Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Жаркий июль»: [La La Love](https://freemusicarchive.org/music/Kellee_Maize/Integration/La_La_Love/), Kellee Maize, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Пятничный фанк»: [High School Snaps](https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_06_High_School_Snaps/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Полночное диско»: [The Architect](https://freemusicarchive.org/music/Mercury_and_the_Architects/Poets__The_Beast_EP/05_Mercury__The_Architects_The_Architect/), Mercury and the Architects, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Двести двадцать»: [Hella](https://freemusicarchive.org/music/Broke_For_Free/Slam_Funk/Broke_For_Free_-_Slam_Funk_-_05_Hella/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Старая школа»: [Old Schoolin'](https://freemusicarchive.org/music/Dolla_Bill/Old_Schoolin/Old_Schoolin_-_Radio_Edit/), Dolla Bill, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Зеркальный шар»: [Presenterator](https://freemusicarchive.org/music/Kevin_MacLeod/Funk_Sampler/Presenterator/), Kevin MacLeod, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Ночная смена»: [Night Owl](https://freemusicarchive.org/music/Broke_For_Free/Directionless_EP/Broke_For_Free_-_Directionless_EP_-_01_Night_Owl/), Broke For Free, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Танцпол»: [Disco High](https://freemusicarchive.org/music/UltraCat/Disco_High/ultracat_-_01_-_disco_high/), UltraCat, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- «Радиохит»: [Love Love Love](https://freemusicarchive.org/music/holiznacc0/power-pop/love-love-love/), HoliznaCC0, [CC0](https://creativecommons.org/publicdomain/zero/1.0/)
- «Неон»: [Rock This House](https://freemusicarchive.org/music/anthem-of-rain/freedom/rock-this-house-instrumental/), Anthem of Rain, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Пряный вечер»: [Verano Sensual](https://incompetech.com/music/royalty-free/), Kevin MacLeod, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Карнавал»: [Notanico Merengue](https://incompetech.com/music/royalty-free/), Kevin MacLeod, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- «Фиеста»: [Do the Pump](https://freemusicarchive.org/music/MrJuan/12_O_Clock/04_-_MrJuan_-_Do_the_Pump_1854/), MrJuan, [CC BY 3.0 FR](https://creativecommons.org/licenses/by/3.0/fr/)

Танцы, персонажи и запасная музыка сделаны для этой игры.

## Публикация

Страница игры: https://nightbaker.github.io/v-takt/. Её открывает каталог https://nightbaker.github.io/party-games/.

Каждое обновление ветки `main` запускает `.github/workflows/pages.yml`: тесты, сборка, публикация. Незаконченную работу держите в других ветках. Если тест не прошёл, на странице остаётся прошлая версия.

`public/remote.js` переводит фокус по кнопкам стрелками пульта. Подключение этого файла в `index.html` не убирайте.
