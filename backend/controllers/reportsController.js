const { User, Specimen, Storage, Project, Inventory } = require('../models');
const { Op } = require('sequelize');
const { Parser } = require('json2csv');
const jsPDF = require('jspdf');

const generateSpecimensReport = async (req, res) => {
  try {
    const { format = 'csv', startDate, endDate, type, status } = req.query;
    
    const where = {};
    if (startDate && endDate) {
      where.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }
    if (type) where.type = type;
    if (status) where.status = status;

    const specimens = await Specimen.findAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['firstName', 'lastName'] },
        { model: Storage, as: 'storage', attributes: ['name', 'location'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    const data = specimens.map(specimen => ({
      'Specimen ID': specimen.specimenId,
      'Type': specimen.type,
      'Sub Type': specimen.subType || '',
      'Quantity': `${specimen.quantity} ${specimen.unit}`,
      'Collection Date': specimen.collectionDate,
      'Quality': specimen.quality,
      'Status': specimen.status,
      'Storage': specimen.storage ? `${specimen.storage.name} (${specimen.storage.location})` : 'Not assigned',
      'Donor ID': specimen.donorId || '',
      'Temperature': specimen.temperature ? `${specimen.temperature}°C` : '',
      'pH': specimen.ph || '',
      'Created By': `${specimen.creator.firstName} ${specimen.creator.lastName}`,
      'Created At': specimen.createdAt.toISOString().split('T')[0],
      'Notes': specimen.notes || ''
    }));

    if (format === 'csv') {
      const parser = new Parser();
      const csv = parser.parse(data);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="specimens-report-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } else if (format === 'pdf') {
      const doc = new jsPDF();
      
      
      doc.setFontSize(16);
      doc.text('Specimens Report', 20, 20);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);
      
      
      let yPos = 50;
      doc.text(`Total Specimens: ${data.length}`, 20, yPos);
      
      
      yPos += 20;
      const headers = ['Specimen ID', 'Type', 'Quantity', 'Status', 'Collection Date'];
      headers.forEach((header, index) => {
        doc.text(header, 20 + (index * 35), yPos);
      });
      
      
      yPos += 10;
      data.slice(0, 30).forEach((item, index) => { // Limit to 30 items for PDF
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.text(item['Specimen ID'], 20, yPos);
        doc.text(item['Type'], 55, yPos);
        doc.text(item['Quantity'], 90, yPos);
        doc.text(item['Status'], 125, yPos);
        doc.text(item['Collection Date'], 160, yPos);
        
        yPos += 8;
      });
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="specimens-report-${new Date().toISOString().split('T')[0]}.pdf"`);
      res.send(Buffer.from(doc.output('arraybuffer')));
    } else {
      res.status(400).json({ message: 'Invalid format. Use csv or pdf' });
    }
  } catch (error) {
    console.error('Generate specimens report error:', error);
    res.status(500).json({ message: 'Server error generating specimens report' });
  }
};

const generateStorageReport = async (req, res) => {
  try {
    const { format = 'csv', type, status } = req.query;
    
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;

    const storages = await Storage.findAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['firstName', 'lastName'] },
        { model: Specimen, as: 'specimens', attributes: ['id'] }
      ],
      order: [['name', 'ASC']]
    });

    const data = storages.map(storage => ({
      'Storage Name': storage.name,
      'Type': storage.type,
      'Location': storage.location,
      'Capacity': storage.capacity,
      'Current Occupancy': storage.currentOccupancy,
      'Utilization %': Math.round((storage.currentOccupancy / storage.capacity) * 100),
      'Temperature': storage.temperature ? `${storage.temperature}°C` : '',
      'Status': storage.status,
      'Compartments': storage.compartments,
      'Specimens Count': storage.specimens.length,
      'Last Maintenance': storage.lastMaintenanceDate || 'N/A',
      'Next Maintenance': storage.nextMaintenanceDate || 'N/A',
      'Created By': `${storage.creator.firstName} ${storage.creator.lastName}`,
      'Created At': storage.createdAt.toISOString().split('T')[0]
    }));

    if (format === 'csv') {
      const parser = new Parser();
      const csv = parser.parse(data);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="storage-report-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } else if (format === 'pdf') {
      const doc = new jsPDF();
      
      doc.setFontSize(16);
      doc.text('Storage Report', 20, 20);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);
      
      let yPos = 50;
      doc.text(`Total Storage Units: ${data.length}`, 20, yPos);
      
      yPos += 20;
      const headers = ['Name', 'Type', 'Location', 'Utilization %', 'Status'];
      headers.forEach((header, index) => {
        doc.text(header, 20 + (index * 35), yPos);
      });
      
      yPos += 10;
      data.slice(0, 30).forEach((item, index) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.text(item['Storage Name'], 20, yPos);
        doc.text(item['Type'], 55, yPos);
        doc.text(item['Location'], 90, yPos);
        doc.text(item['Utilization %'].toString(), 125, yPos);
        doc.text(item['Status'], 160, yPos);
        
        yPos += 8;
      });
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="storage-report-${new Date().toISOString().split('T')[0]}.pdf"`);
      res.send(Buffer.from(doc.output('arraybuffer')));
    } else {
      res.status(400).json({ message: 'Invalid format. Use csv or pdf' });
    }
  } catch (error) {
    console.error('Generate storage report error:', error);
    res.status(500).json({ message: 'Server error generating storage report' });
  }
};

const generateProjectsReport = async (req, res) => {
  try {
    const { format = 'csv', status, priority, startDate, endDate } = req.query;
    
    const where = {};
    if (startDate && endDate) {
      where.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate)]
      };
    }
    if (status) where.status = status;
    if (priority) where.priority = priority;

    const projects = await Project.findAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['firstName', 'lastName'] },
        { model: Specimen, as: 'specimens', attributes: ['id'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    const data = projects.map(project => ({
      'Project Code': project.projectCode,
      'Title': project.title,
      'Principal Investigator': project.principalInvestigator,
      'Department': project.department || '',
      'Status': project.status,
      'Priority': project.priority,
      'Start Date': project.startDate,
      'End Date': project.endDate || 'Ongoing',
      'Budget': project.budget ? `$${project.budget}` : 'N/A',
      'Funding': project.funding || '',
      'Specimens Count': project.specimens.length,
      'Documents Count': project.documents ? project.documents.length : 0,
      'Created By': `${project.creator.firstName} ${project.creator.lastName}`,
      'Created At': project.createdAt.toISOString().split('T')[0]
    }));

    if (format === 'csv') {
      const parser = new Parser();
      const csv = parser.parse(data);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="projects-report-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } else if (format === 'pdf') {
      const doc = new jsPDF();
      
      doc.setFontSize(16);
      doc.text('Projects Report', 20, 20);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);
      
      let yPos = 50;
      doc.text(`Total Projects: ${data.length}`, 20, yPos);
      
      yPos += 20;
      const headers = ['Code', 'Title', 'Status', 'Priority', 'Start Date'];
      headers.forEach((header, index) => {
        doc.text(header, 20 + (index * 35), yPos);
      });
      
      yPos += 10;
      data.slice(0, 30).forEach((item, index) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.text(item['Project Code'], 20, yPos);
        doc.text(item['Title'].substring(0, 15), 55, yPos);
        doc.text(item['Status'], 90, yPos);
        doc.text(item['Priority'], 125, yPos);
        doc.text(item['Start Date'], 160, yPos);
        
        yPos += 8;
      });
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="projects-report-${new Date().toISOString().split('T')[0]}.pdf"`);
      res.send(Buffer.from(doc.output('arraybuffer')));
    } else {
      res.status(400).json({ message: 'Invalid format. Use csv or pdf' });
    }
  } catch (error) {
    console.error('Generate projects report error:', error);
    res.status(500).json({ message: 'Server error generating projects report' });
  }
};

const generateInventoryReport = async (req, res) => {
  try {
    const { format = 'csv', category, status, lowStock } = req.query;
    
    const where = {};
    if (category) where.category = category;
    if (status) where.status = status;
    if (lowStock === 'true') {
      where[Op.and] = [
        { quantity: { [Op.lte]: { [Op.col]: 'minThreshold' } } }
      ];
    }

    const inventory = await Inventory.findAll({
      where,
      include: [
        { model: User, as: 'creator', attributes: ['firstName', 'lastName'] }
      ],
      order: [['itemName', 'ASC']]
    });

    const data = inventory.map(item => ({
      'Item Name': item.itemName,
      'Category': item.category,
      'Sub Category': item.subCategory || '',
      'Brand': item.brand || '',
      'Model': item.model || '',
      'Serial Number': item.serialNumber || '',
      'Quantity': item.quantity,
      'Unit': item.unit,
      'Min Threshold': item.minThreshold,
      'Stock Status': item.quantity <= item.minThreshold ? 'Low Stock' : 'OK',
      'Condition': item.condition,
      'Status': item.status,
      'Location': item.location || '',
      'Purchase Date': item.purchaseDate || 'N/A',
      'Expiry Date': item.expiryDate || 'N/A',
      'Cost': item.cost ? `$${item.cost}` : 'N/A',
      'Supplier': item.supplier || '',
      'Created By': `${item.creator.firstName} ${item.creator.lastName}`,
      'Created At': item.createdAt.toISOString().split('T')[0]
    }));

    if (format === 'csv') {
      const parser = new Parser();
      const csv = parser.parse(data);
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="inventory-report-${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csv);
    } else if (format === 'pdf') {
      const doc = new jsPDF();
      
      doc.setFontSize(16);
      doc.text('Inventory Report', 20, 20);
      doc.setFontSize(10);
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, 30);
      
      let yPos = 50;
      doc.text(`Total Items: ${data.length}`, 20, yPos);
      
      yPos += 20;
      const headers = ['Item Name', 'Category', 'Quantity', 'Status', 'Stock Status'];
      headers.forEach((header, index) => {
        doc.text(header, 20 + (index * 30), yPos);
      });
      
      yPos += 10;
      data.slice(0, 30).forEach((item, index) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }
        
        doc.text(item['Item Name'].substring(0, 12), 20, yPos);
        doc.text(item['Category'], 50, yPos);
        doc.text(item['Quantity'].toString(), 80, yPos);
        doc.text(item['Status'], 110, yPos);
        doc.text(item['Stock Status'], 140, yPos);
        
        yPos += 8;
      });
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="inventory-report-${new Date().toISOString().split('T')[0]}.pdf"`);
      res.send(Buffer.from(doc.output('arraybuffer')));
    } else {
      res.status(400).json({ message: 'Invalid format. Use csv or pdf' });
    }
  } catch (error) {
    console.error('Generate inventory report error:', error);
    res.status(500).json({ message: 'Server error generating inventory report' });
  }
};

module.exports = {
  generateSpecimensReport,
  generateStorageReport,
  generateProjectsReport,
  generateInventoryReport
};
