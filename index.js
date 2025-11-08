const JSZip = require('jszip');
const PDFDocument = require('pdfkit');
const fs = require('fs-extra');
const path = require('path');

class ZipToPdfConverter {
    constructor() {
        this.zip = new JSZip();
    }

    /**
     * Crée une structure ZIP exemple
     */
    async createExampleZip() {
        console.log('📦 Création de la structure ZIP exemple...');

        // Structure de dossiers et fichiers
        const structure = {
            'projet/': null,
            'projet/src/': null,
            'projet/src/main.js': `console.log('Hello World');

function main() {
    console.log('Fonction principale');
    return true;
}

module.exports = { main };`,
            
            'projet/src/utils.js': `function helperFunction() {
    /**
     * Fonction utilitaire
     */
    return 42;
}

function calculate(a, b) {
    return a + b;
}

module.exports = {
    helperFunction,
    calculate
};`,
            
            'projet/docs/': null,
            'projet/docs/readme.txt': `# MON PROJET

Ceci est le fichier README

## Instructions:
1. Lancer main.js
2. Configurer les paramètres
3. Profiter du résultat

## Fonctionnalités:
- Feature 1
- Feature 2
- Feature 3`,
            
            'projet/data/': null,
            'projet/data/config.json': `{
    "version": "1.0.0",
    "settings": {
        "debug": true,
        "maxItems": 100,
        "timeout": 30000
    },
    "database": {
        "host": "localhost",
        "port": 5432,
        "name": "myapp"
    }
}`,
            
            'projet/data/sample.csv': `id,name,value,category
1,item1,10.5,A
2,item2,20.3,B
3,item3,15.7,A
4,item4,25.1,C
5,item5,12.8,B`,
            
            'projet/tests/': null,
            'projet/tests/test_main.js': `const assert = require('assert');
const { main } = require('../src/main');

describe('Tests Main', function() {
    it('should return true', function() {
        const result = main();
        assert.strictEqual(result, true);
    });
    
    it('should handle edge cases', function() {
        // Test des cas limites
        assert.strictEqual(1 + 1, 2);
    });
});`,
            
            'projet/rapports/': null,
            'projet/rapports/analyse.md': `# Analyse du Projet

## Introduction
Ceci est une analyse détaillée du projet.

## Architecture
- Frontend: React
- Backend: Node.js
- Database: PostgreSQL

## Performance
Les tests de performance montrent de bons résultats.`,
            
            'projet/LICENSE': `MIT License

Copyright (c) 2024 Mon Projet

Permission est hereby granted...`,
            
            'projet/package.json': `{
    "name": "mon-projet",
    "version": "1.0.0",
    "description": "Description de mon projet",
    "main": "src/main.js",
    "scripts": {
        "start": "node src/main.js",
        "test": "mocha tests/",
        "dev": "nodemon src/main.js"
    },
    "dependencies": {
        "express": "^4.18.0",
        "mongoose": "^7.0.0"
    },
    "devDependencies": {
        "mocha": "^10.0.0",
        "nodemon": "^2.0.0"
    }
}`
        };

        // Ajouter chaque fichier/dossier au ZIP
        for (const [filePath, content] of Object.entries(structure)) {
            if (content === null) {
                // C'est un dossier
                this.zip.folder(filePath);
            } else {
                // C'est un fichier
                this.zip.file(filePath, content);
            }
        }

        // Générer le fichier ZIP
        const zipBuffer = await this.zip.generateAsync({
            type: 'nodebuffer',
            compression: 'DEFLATE'
        });

        const zipFilename = 'mon_projet_structure.zip';
        await fs.writeFile(zipFilename, zipBuffer);
        
        console.log(`✅ ZIP créé: ${zipFilename}`);
        return zipFilename;
    }

    /**
     * Convertit un ZIP en PDF organisé
     */
    async convertZipToPdf(zipPath, pdfOutput) {
        console.log(`📄 Conversion de ${zipPath} en PDF...`);

        // Lire le fichier ZIP
        const zipData = await fs.readFile(zipPath);
        const zip = await JSZip.loadAsync(zipData);

        // Créer le document PDF
        const doc = new PDFDocument({
            margin: 50,
            size: 'A4'
        });

        // Pipe vers le fichier de sortie
        const stream = fs.createWriteStream(pdfOutput);
        doc.pipe(stream);

        // En-tête
        this.addHeader(doc, `STRUCTURE COMPLÈTE: ${zipPath}`);

        // Traiter tous les fichiers du ZIP
        const files = [];
        zip.forEach((relativePath, file) => {
            files.push({ path: relativePath, file });
        });

        // Trier par ordre alphabétique
        files.sort((a, b) => a.path.localeCompare(b.path));

        let pageNumber = 1;
        
        for (const { path: filePath, file } of files) {
            // Vérifier si on besoin d'une nouvelle page
            if (doc.y > 650) {
                this.addFooter(doc, pageNumber);
                doc.addPage();
                pageNumber++;
                this.addHeader(doc, `STRUCTURE COMPLÈTE: ${zipPath}`);
            }

            await this.addFileToPdf(doc, filePath, file);
        }

        // Pied de page final
        this.addFooter(doc, pageNumber);

        // Finaliser le PDF
        doc.end();

        return new Promise((resolve, reject) => {
            stream.on('finish', () => {
                console.log(`✅ PDF généré: ${pdfOutput}`);
                resolve(pdfOutput);
            });
            stream.on('error', reject);
        });
    }

    /**
     * Ajoute l'en-tête au PDF
     */
    addHeader(doc, title) {
        doc.fontSize(16)
           .font('Helvetica-Bold')
           .fillColor('blue')
           .text(title, 50, 50, { align: 'center' });
        
        doc.moveDown(2);
    }

    /**
     * Ajoute le pied de page au PDF
     */
    addFooter(doc, pageNumber) {
        const bottom = doc.page.height - 50;
        
        doc.fontSize(8)
           .font('Helvetica')
           .fillColor('gray')
           .text(`Page ${pageNumber}`, 50, bottom, { align: 'center' });
    }

    /**
     * Ajoute un fichier/dossier au PDF
     */
    async addFileToPdf(doc, filePath, file) {
        const startY = doc.y;
        const leftMargin = 50;
        const rightMargin = doc.page.width - 50;

        // Style pour le chemin
        doc.fontSize(10)
           .font('Helvetica-Bold')
           .fillColor('blue');

        if (file.dir) {
            // C'est un dossier
            doc.text(`📁 ${filePath}`, leftMargin);
        } else {
            // C'est un fichier
            doc.text(`📄 ${filePath}`, leftMargin);
            
            // Contenu du fichier
            try {
                const content = await file.async('string');
                this.addFileContent(doc, content, leftMargin);
            } catch (error) {
                doc.fontSize(8)
                   .font('Helvetica')
                   .fillColor('red')
                   .text(`❌ Impossible de lire le fichier: ${error.message}`);
            }
        }

        doc.moveDown();
    }

    /**
     * Ajoute le contenu d'un fichier au PDF
     */
    addFileContent(doc, content, leftMargin) {
        const maxContentLength = 2000;
        let displayContent = content;

        // Tronquer si trop long
        if (content.length > maxContentLength) {
            displayContent = content.substring(0, maxContentLength) + 
                           '\n\n[... CONTENU TRONQUÉ POUR RAISON DE LISIBILITÉ ...]';
        }

        // Style pour le contenu
        doc.fontSize(7)
           .font('Courier')
           .fillColor('black');

        // Background pour le contenu
        const contentStartY = doc.y + 5;
        
        // Ajouter le contenu avec gestion des sauts de ligne
        const lines = displayContent.split('\n');
        let currentY = contentStartY;

        for (const line of lines) {
            if (currentY > doc.page.height - 100) {
                doc.addPage();
                currentY = 50;
            }
            
            doc.text(line, leftMargin + 10, currentY, {
                width: doc.page.width - leftMargin - 60,
                align: 'left'
            });
            
            currentY += 10;
        }

        doc.y = currentY + 10;
    }

    /**
     * Traite un ZIP existant
     */
    async processExistingZip(zipPath) {
        if (!await fs.pathExists(zipPath)) {
            throw new Error(`❌ Le fichier ${zipPath} n'existe pas!`);
        }

        const pdfOutput = path.basename(zipPath, '.zip') + '_structure.pdf';
        return await this.convertZipToPdf(zipPath, pdfOutput);
    }
}

// Fonction principale
async function main() {
    const converter = new ZipToPdfConverter();
    
    try {
        console.log('🚀 Démarrage du convertisseur ZIP vers PDF...\n');
        
        // Créer un exemple
        const zipFile = await converter.createExampleZip();
        
        // Convertir en PDF
        await converter.convertZipToPdf(zipFile, 'structure_complete.pdf');
        
        console.log('\n✅ Processus terminé avec succès!');
        console.log('📦 Fichier ZIP créé: mon_projet_structure.zip');
        console.log('📄 Fichier PDF créé: structure_complete.pdf');
        
    } catch (error) {
        console.error('❌ Erreur:', error.message);
    }
}

// Exporter la classe
module.exports = ZipToPdfConverter;

// Lancer si exécuté directement
if (require.main === module) {
    main();
  }
