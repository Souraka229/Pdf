const ZipToPdfConverter = require('./index');

async function createExample() {
    const converter = new ZipToPdfConverter();
    
    try {
        console.log('🎯 Création d\'un exemple de structure...');
        await converter.createExampleZip();
        console.log('✅ Exemple créé avec succès!');
    } catch (error) {
        console.error('❌ Erreur:', error.message);
    }
}

// Lancer la création d'exemple
if (require.main === module) {
    createExample();
}
