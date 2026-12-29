# Tebex: від «Continue Setup» до першої тестової оплати

Для власника. Написано 2026-12-29 за документацією Tebex; чого в ній нема або що не перевірено, так і підписано.
Ключі нікому не надсилай і не встав у чат: ти сам вставляєш їх у Vercel і в консоль сервера.

## Спершу прочитай

- **Гроші не приймаються, доки Tebex не схвалить магазин.** До того працює лише тестовий режим. Скільки триває
  перевірка магазину, у документації не сказано, тому «завтра» не гарантоване.
  [Project Review Process](https://docs.tebex.io/creators/initial-setup-guide/project-review-process)
- **Випадкові нагороди Tebex забороняє** ([Acceptable Use Policy, 1.6](https://www.tebex.io/terms-acceptable-use-policy)).
  Ти вирішив продавати ключі. Ризик: відмова на перевірці або вимкнений магазин пізніше. Описи пиши чесно: ключ дає
  випадковий скін. Приховувати це не можна.
- **Не вмикай справжню оплату, доки на сервері гри нема оновлення з командою `dr ruby pay` і плагіна Tebex.**
  Інакше гравець заплатить, а рубіни не прийдуть.

Порядок: вітрина, товар, пошта, гаманець (ці чотири можна вже зараз) → плагін на сервер → ключі у Vercel → тест →
«Submit for Review».

## Пункт «Create your storefront»

1. Ліворуч **Storefront** → **Create Storefront** → назва `Domerun`, будь-який шаблон.
2. Заміни типовий текст головної сторінки: з типовим магазин не схвалять. Можна так (перевіряють англійською):

   ```
   Domerun is a Ukrainian Minecraft Java server: a co-op roguelike shooter with its own islands, raids, bosses and duels.
   Here you can get blue rubies, the in-game currency. Website: https://domerun.com
   Server address: 149.50.101.237:25949
   Support: Telegram @forzeoldgg
   ```
3. Збережи й **увімкни** вітрину на сторінці Storefront.

Для оплати з нашого сайту (Headless API) **окремого виду вітрини, заявки чи платного плану документація не вимагає**.
Платний Plus потрібен для свого домену самого магазину Tebex, нам він не треба. Дозволити десь адресу повернення
(`domerun.com`) у документації теж не просять. Налаштування «Webstore Management Features», яке вимикає вітрину
Tebex, не чіпай, доки магазин не схвалений (це порада, не правило).

## Пункт «Create a package»

1. **Packages** → **Add New** → **Category**, назва `Rubies`.
2. **Add New** → **Package**:
   - Name: `10 Rubies`
   - Category: `Rubies`
   - Price: разовий платіж (**One-Time**, не підписка). Сума у валюті магазину, що дорівнює **10 гривням** за
     сьогоднішнім курсом. Гривні в Tebex нема, тому курс трохи гулятиме.
   - Description (встав як є):

   ```
   10 blue rubies, the in-game currency of the Domerun Minecraft Java server (domerun.com).
   To get more rubies, increase the quantity.

   Rubies are spent only inside the game (tablet, Shop button):
   - VIP for 30 days, 49 rubies: golden nickname and VIP tag (chat, player list, above the head); level-up cases
     up to 1 per week instead of 1 per month; twice as many duel tickets from raids; double reward for winning
     a duel; energy restores by 1 every 2 hours instead of 4.
   - Case key, 10 rubies: opens one case, which gives a RANDOM weapon or knife skin. Cases themselves are not sold.

   Delivery is automatic, to the nickname you enter, usually within a few minutes after payment.
   Rubies cannot be exchanged for real money.
   ```
   Українською те саме: 10 синіх рубінів, ігрова валюта; кількість збільшує число рубінів; витрачаються лише в грі
   на VIP (30 днів, перелік переваг) і кейсовий ключ (випадковий скін); доставка автоматична; на гроші не міняються.
3. **Не вмикай:** Quantity Lock (сума перестане працювати), User Limit, Global Limit, підписку, Gift Cards.
4. **Deliverables** → **Game Server Commands** (команда купівлі, Initial):

   ```
   dr ruby pay {transaction} {username} {purchaseQuantity}
   ```
   - **Остаточний текст команди підтвердить M256** (у грі її ще робимо). Не вмикай оплату, доки не підтверджено.
   - Без `/` на початку.
   - `{purchaseQuantity}` це кількість **пачок**, гра сама множить її на 10 (`shop.rubies_per_pack` у налаштуваннях
     гри). Нуль після змінної **не дописуй**: вийшло б у 10 разів більше.
   - У шестерні біля команди: виконувати, **навіть якщо гравець не в грі**.
5. Збережи.

Плату платіжної системи знає наперед: наприклад, PayPal бере 2,49 % + $0,40 з покупки, плюс Tebex 5 %. З покупки на
10 рубінів майже все піде на комісії.
[Fees](https://docs.tebex.io/creators/pricing-overview/tebex-fees-and-billing-overview)

## Пункт «Confirm customer support contact»

**Settings** → **Checkout** → **Customer Support Email**: пошта, яку ти читаєш. Туди Tebex пересилатиме скарги
гравців.

## Пункт «Link Wallet»

1. **Payments** → **Wallet** → **Setup My Wallet**: пошта, справжні ім'я й адреса (вручну, без автозаповнення).
2. Підтверди особу: потрібно **18+**, документ і телефон (сервіс Onfido). Зазвичай кілька хвилин, інколи довше.
   Без цього магазин не візьмуть на перевірку.
   [Identity Verification](https://docs.tebex.io/creators/initial-setup-guide/identity-verification-with-tebex)
3. Додай спосіб виплати (PayPal найшвидший). Новий спосіб має паузу 5 днів. Гроші стають доступними в середньому
   через 14 днів після покупки; виплата від $5.

## Пункт «Configure product delivery» (плагін на сервер гри)

Зробимо разом: файл на хостинг заливає Claude за твоєю командою, секрет вводиш ти.

1. **Game Servers** (Integrations) → додай сервер Minecraft Java → скачай плагін **Bukkit** (Paper підтримується;
   чи працює саме на нашій версії, ще не перевірено).
2. `.jar` у теку `plugins/` на сервері → «Рестарт» у панелі.
3. У консолі панелі: `tebex secret ТВІЙ_СЕКРЕТ` (секрет: Game Servers → Edit), потім `tebex info`: має показати назву
   магазину.
4. У Game Servers постав **Command Expiry: Never**, щоб покупка не згоріла, поки сервер вимкнений.

Команди виконуються зазвичай за 1–3 хвилини після оплати.
[Commands](https://docs.tebex.io/creators/command-management/an-introduction-to-commands)

## Ключі у Vercel

Vercel → проєкт сайту → **Settings** → **Environment Variables** (для Production; для пробної збірки також Preview):

| Назва | Що вставити | Де взяти |
|---|---|---|
| `TEBEX_PUBLIC_TOKEN` | Public Token | Developers → API Keys |
| `TEBEX_PRIVATE_KEY` | Private Key, познач **Sensitive** | там само |
| `TEBEX_PACKAGE_ID` | номер товару `10 Rubies` | відкрий `https://headless.tebex.io/api/accounts/ТВІЙ_PUBLIC_TOKEN/packages` і візьми `"id"` |

Private Key відкриває повний доступ до магазину: лише у Vercel, ніколи в код, чат чи скріншот. Витік: перевипусти на
тій самій сторінці API Keys. Після збереження зроби **Redeploy**: стара збірка нових змінних не бачить.

`TEBEX_PACK_SIZE` не задавай. Він потрібен, лише якщо товар буде не на 10 рубінів (тоді те саме число має стояти в
`shop.rubies_per_pack` гри).

## Перевірка без грошей

**Спершу Manual Payment** (сайт і Test Mode не потрібні, чужі нічого безкоштовно не отримають):

1. **Payments** → **Manual Payment** на свій нік, товар `10 Rubies`, **кількість 5**: у грі за кілька хвилин має
   з'явитися **рівно 50** рубінів і **один раз**. Якщо поля кількості там нема (документація про нього не каже), видай
   один раз: має прийти 10, а кількість 5 перевіриш кроком нижче.

**Потім шлях через сайт, лише на кілька хвилин:**

2. **Settings** → **Checkout** → **Test Mode: On**. Поки він увімкнений, **будь-хто, хто відкриє оплату на сайті,
   отримає рубіни безкоштовно**.
3. Відкрий `https://domerun.com/shop?nick=ТВІЙ_НІК&amount=49` (сторінка там з'явиться, лише коли дозволиш її
   опублікувати), натисни «Оплатити», на сторінці Tebex вибери **Test Payments**.
4. Перевір: кількість на сторінці Tebex 5, прийшло **рівно 50** рубінів і **один раз**, після оплати повернуло на
   «Дякуємо».
5. **Одразу Test Mode: Off** → **Remove Test Payments**.
6. **Submit for Review** (кнопка вгорі праворуч з'явиться, коли всі пункти виконані).

## Повернення грошей

- Типово в Tebex **без повернень** (крім випадків, коли товар не доставлено). Залиш так: Project → Refund Policy.
- Спірні списання (chargeback) Tebex розбирає сам (Seller Protection).
- Якщо ти все ж повернув гроші, рубіни самі не зникнуть: команди, що їх забирає, поки нема.
- «Гроші зняли, рубінів нема»: **Payments** → знайди платіж за ніком; перевір, що плагін відповідає на `tebex info`,
  і відправ команди ще раз (**Game Servers** → **Resend**).
- Офлайн-магазин **не перевіряє ніки**: з помилкою в ніку рубіни підуть на інший нік, і це доведеться виправляти
  руками.

## Коли оплата запрацює

Сторінка `/shop` зараз схована від пошуку й без посилань у меню. Скажи, коли відкрити: це окрема маленька правка.
