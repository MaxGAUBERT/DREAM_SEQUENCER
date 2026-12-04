





export default function AddPattern ({onSelect, patterns, setPatterns, colorByIndex, setInstrumentList}) {

    const handleAddPattern = () => {
    const id = Math.max(-1, ...patterns.map((pattern) => Number(pattern.id)).filter(Number.isSafeInteger)) + 1;
    const newPattern = {
      id,
      name: `Pattern ${id + 1}`,
      color: colorByIndex(patterns.length),
    };

    setPatterns((prevPatterns) => [...prevPatterns, newPattern]);
    
    // Ajouter uniquement les grilles manquantes pour le nouveau pattern
    setInstrumentList(prev => {
      const newList = { ...prev };
      Object.keys(newList).forEach(inst => {
        const instrument = newList[inst];
        const grids = instrument.grids ?? {};
        newList[inst] = {
          ...instrument,
          grids: { ...grids, [id]: Array(16).fill(false) },
        };
      });
      return newList;
    });

    onSelect(newPattern.id);
  };


  return (
      <button type="button"
        onClick={handleAddPattern}
        className="w-15 h-15 rounded-full border-4 border-white transition-all duration-150 ease-in-out"
        style={{ backgroundColor: "black" }}     
        title="Add pattern" 
      >
        +
      </button>
  )
}
