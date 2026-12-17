const VisitorDialogue = (() => {
    const lines = {
        santa: [
            { display: '¡Ho, ho, ho! ¡A rescatar regalos!', spoken: '¡Jo, jo, jo! ¡A rescatar regalos!' },
            { display: '¡Cada regalo enciende la Navidad!', spoken: '¡Cada regalo enciende la Navidad!' },
            { display: '¡Ese combo merece un aplauso!', spoken: '¡Ese combo merece un aplauso!' },
            { display: '¡Cuidado con el carbón, pequeños héroes!', spoken: '¡Cuidado con el carbón, pequeños héroes!' },
            { display: '¡La Navidad cuenta con ustedes!', spoken: '¡La Navidad cuenta con ustedes!' },
            { display: '¡Don Musgo no apagará esta fiesta!', spoken: '¡Don Musgo no apagará esta fiesta!' },
            { display: '¡Sigan así, ya casi salvamos la Navidad!', spoken: '¡Sigan así, ya casi salvamos la Navidad!' }
        ],
        elf: [
            { display: '¡Ustedes pueden, niños!', spoken: '¡Ustedes pueden, niños!' },
            { display: '¡Atrapen esos regalos voladores!', spoken: '¡Atrapen esos regalos voladores!' },
            { display: '¡Esquiven el carbón y sigan sumando!', spoken: '¡Esquiven el carbón y sigan sumando!' },
            { display: '¡Qué reflejos tan navideños!', spoken: '¡Qué reflejos tan navideños!' },
            { display: '¡Busquen los poderes mágicos!', spoken: '¡Busquen los poderes mágicos!' },
            { display: '¡Que no se escape ningún regalo!', spoken: '¡Que no se escape ningún regalo!' },
            { display: '¡Don Musgo no podrá con este equipo!', spoken: '¡Don Musgo no podrá con este equipo!' }
        ]
    };

    function pick(kind, previous = -1, random = Math.random) {
        const choices = lines[kind];
        if (!choices) throw new Error(`Unknown visitor: ${kind}`);
        const last = Number.isInteger(previous) && previous >= 0 && previous < choices.length ? previous : -1;
        const poolSize = choices.length - (last < 0 ? 0 : 1);
        let index = Math.min(poolSize - 1, Math.max(0, Math.floor(random() * poolSize)));
        if (last >= 0 && index >= last) index++;
        return { index, ...choices[index] };
    }

    return { pick };
})();

if (typeof module !== 'undefined') module.exports = VisitorDialogue;
