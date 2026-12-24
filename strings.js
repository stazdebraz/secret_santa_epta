// Every word in the game. Entries with blanks to fill are functions.
// Russian never puts a name in a case other than nominative, or uses a past-tense
// verb about a person, because names can't be declined or gendered reliably.
const STRINGS = {
  ru: {
    title: "Лотерея Тайного Санты",
    containerLegend: "Посуда деда",
    jar: "Банки", sack: "Мешки", shaker: "Шейкеры", stocking: "Носки", bauble: "Шары",
    numbers: "Номера", names: "Имена",
    finale: "Подарки есть у всех. С Новым годом!",
    editNames: "Изменить имена", startOver: "Начать заново", seeMoves: "Все ходы",
    opens: "открывает подарок",
    takesFrom: (from) => `ворует подарок! Жертва: ${from}`,
    saidOpens: (name, n) => `${name} открывает подарок ${n}.`,
    saidTakes: (name, n, from) => `${name} забирает подарок ${n}. Прежний владелец: ${from}.`,
    allMoves: "Все ходы", close: "Закрыть",
    movedOpen: (name, n) => `${name} получает подарок ${n} от Санты`,
    movedTake: (name, n, from) => `${name} забирает подарок ${n}. Прежний владелец: ${from}`,
    setupTitle: "Кто какой подарок принёс?",
    setupText: "Впишите имя и номер подарка, который принёс этот человек. Свой подарок никому не выпадет.",
    addPerson: "Добавить участника", remove: "Убрать", cancel: "Отмена", saveNames: "Сохранить",
    rowLabel: "Имя", numberLabel: "Номер подарка",
    tooMany: (max) => `Максимум участников: ${max}.`,
    blank: "Впишите имя в пустую строку или уберите её.",
    badNumber: (name, max) => `${name}: номер подарка должен быть от 1 до ${max}.`,
    sameNumber: (n, name) => `Подарок ${n} уже занят: ${name}.`,
    twice: (name) => `Имя «${name}» есть в списке дважды. Добавьте первую букву фамилии.`,
    resetTitle: "Начать заново?",
    resetText: "Текущие результаты сотрутся, и жеребьёвка пройдёт заново.",
    resetNo: "Оставить результаты", resetYes: "Начать заново",
  },
};
