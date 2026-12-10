function hitungJarakMeter(lat1, lng1, lat2, lng2) {
  const radiusBumi = 6371000;
  const konversiRadian = Math.PI / 180;
  const selisihLat = (lat2 - lat1) * konversiRadian;
  const selisihLng = (lng2 - lng1) * konversiRadian;

  const lat1Radian = lat1 * konversiRadian;
  const lat2Radian = lat2 * konversiRadian;

  const a =
    Math.sin(selisihLat / 2) * Math.sin(selisihLat / 2) +
    Math.cos(lat1Radian) *
      Math.cos(lat2Radian) *
      Math.sin(selisihLng / 2) *
      Math.sin(selisihLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(radiusBumi * c);
}

function buatGraph(daftarLokasiInput, daftarJalanInput) {
  const graph = {};
  const kamusLokasi = {};

  for (let i = 0; i < daftarLokasiInput.length; i++) {
    const lokasi = daftarLokasiInput[i];
    graph[lokasi.id] = [];
    kamusLokasi[lokasi.id] = lokasi;
  }

  for (let i = 0; i < daftarJalanInput.length; i++) {
    const idA = daftarJalanInput[i][0];
    const idB = daftarJalanInput[i][1];

    const lokasiA = kamusLokasi[idA];
    const lokasiB = kamusLokasi[idB];

    if (!lokasiA || !lokasiB) {
      continue;
    }

    const jarak = hitungJarakMeter(lokasiA.lat, lokasiA.lng, lokasiB.lat, lokasiB.lng);

    graph[idA].push({ ke: idB, jarak: jarak });
    graph[idB].push({ ke: idA, jarak: jarak });
  }

  return graph;
}

function bfs(graph, idAwal) {
  if (!graph[idAwal]) {
    return [];
  }

  const antrean = [idAwal];
  const sudahDikunjungi = {};
  const urutanKunjungan = [];

  sudahDikunjungi[idAwal] = true;

  while (antrean.length > 0) {
    const nodeSekarang = antrean.shift();
    urutanKunjungan.push(nodeSekarang);

    const daftarTetangga = graph[nodeSekarang];
    for (let i = 0; i < daftarTetangga.length; i++) {
      const idTetangga = daftarTetangga[i].ke;

      if (!sudahDikunjungi[idTetangga]) {
        sudahDikunjungi[idTetangga] = true;
        antrean.push(idTetangga);
      }
    }
  }

  return urutanKunjungan;
}

function dfs(graph, idAwal) {
  if (!graph[idAwal]) {
    return [];
  }

  const sudahDikunjungi = {};
  const urutanKunjungan = [];

  function telusuri(idSekarang) {
    sudahDikunjungi[idSekarang] = true;
    urutanKunjungan.push(idSekarang);

    const daftarTetangga = graph[idSekarang];
    for (let i = 0; i < daftarTetangga.length; i++) {
      const idTetangga = daftarTetangga[i].ke;

      if (!sudahDikunjungi[idTetangga]) {
        telusuri(idTetangga);
      }
    }
  }

  telusuri(idAwal);

  return urutanKunjungan;
}

function semuaTerhubung(graph, idAwal, daftarIdTujuan) {
  if (!daftarIdTujuan || daftarIdTujuan.length === 0) {
    return true;
  }

  const hasilBfs = bfs(graph, idAwal);

  const bisaDicapai = {};
  for (let i = 0; i < hasilBfs.length; i++) {
    bisaDicapai[hasilBfs[i]] = true;
  }

  for (let i = 0; i < daftarIdTujuan.length; i++) {
    const idTujuan = daftarIdTujuan[i];
    if (!bisaDicapai[idTujuan]) {
      return false;
    }
  }

  return true;
}

function dijkstra(graph, asal, tujuan) {
  if (!graph[asal] || !graph[tujuan]) {
    return { jarak: Infinity, jalur: [] };
  }

  const daftarSemuaNode = Object.keys(graph);
  const jarakTerpendek = {};
  const nodeSebelumnya = {};
  const sudahDiproses = {};

  for (let i = 0; i < daftarSemuaNode.length; i++) {
    const namaNode = daftarSemuaNode[i];
    jarakTerpendek[namaNode] = Infinity;
    nodeSebelumnya[namaNode] = null;
    sudahDiproses[namaNode] = false;
  }
  jarakTerpendek[asal] = 0;

  while (true) {
    let nodeTerdekat = null;
    let jarakMinimum = Infinity;

    for (let i = 0; i < daftarSemuaNode.length; i++) {
      const namaNode = daftarSemuaNode[i];
      if (!sudahDiproses[namaNode] && jarakTerpendek[namaNode] < jarakMinimum) {
        jarakMinimum = jarakTerpendek[namaNode];
        nodeTerdekat = namaNode;
      }
    }

    if (nodeTerdekat === null) {
      break;
    }

    if (nodeTerdekat === tujuan) {
      break;
    }

    sudahDiproses[nodeTerdekat] = true;

    const daftarTetangga = graph[nodeTerdekat];
    for (let i = 0; i < daftarTetangga.length; i++) {
      const tetangga = daftarTetangga[i];
      const idTetangga = tetangga.ke;

      if (sudahDiproses[idTetangga]) {
        continue;
      }

      const jarakBaru = jarakTerpendek[nodeTerdekat] + tetangga.jarak;
      if (jarakBaru < jarakTerpendek[idTetangga]) {
        jarakTerpendek[idTetangga] = jarakBaru;
        nodeSebelumnya[idTetangga] = nodeTerdekat;
      }
    }
  }

  if (jarakTerpendek[tujuan] === Infinity) {
    return { jarak: Infinity, jalur: [] };
  }

  const jalurTerbalik = [];
  let nodeSekarang = tujuan;
  while (nodeSekarang !== null) {
    jalurTerbalik.push(nodeSekarang);
    nodeSekarang = nodeSebelumnya[nodeSekarang];
  }

  const jalur = [];
  for (let i = jalurTerbalik.length - 1; i >= 0; i--) {
    jalur.push(jalurTerbalik[i]);
  }

  return {
    jarak: jarakTerpendek[tujuan],
    jalur: jalur
  };
}

function ruteSesuaiUrutan(graph, idAwal, daftarIdTujuan) {
  if (!idAwal || !daftarIdTujuan || daftarIdTujuan.length === 0) {
    return null;
  }

  if (!semuaTerhubung(graph, idAwal, daftarIdTujuan)) {
    return null;
  }

  const urutan = [idAwal];
  for (let i = 0; i < daftarIdTujuan.length; i++) {
    urutan.push(daftarIdTujuan[i]);
  }

  const ruas = [];
  let total = 0;

  for (let i = 0; i < urutan.length - 1; i++) {
    const dari = urutan[i];
    const ke = urutan[i + 1];

    const hasilDijkstra = dijkstra(graph, dari, ke);
    if (hasilDijkstra.jarak === Infinity) {
      return null;
    }

    ruas.push({
      dari: dari,
      ke: ke,
      jarak: hasilDijkstra.jarak,
      jalur: hasilDijkstra.jalur
    });

    total = total + hasilDijkstra.jarak;
  }

  return {
    urutan: urutan,
    ruas: ruas,
    total: total
  };
}

function buatPohon(graph, idAwal) {
  if (!graph[idAwal]) {
    return null;
  }

  const akar = {
    id: idAwal,
    induk: null,
    anak: []
  };

  const antrean = [akar];
  const sudahDikunjungi = {};
  sudahDikunjungi[idAwal] = true;

  while (antrean.length > 0) {
    const nodeSekarang = antrean.shift();
    const daftarTetangga = graph[nodeSekarang.id];

    for (let i = 0; i < daftarTetangga.length; i++) {
      const idTetangga = daftarTetangga[i].ke;

      if (!sudahDikunjungi[idTetangga]) {
        sudahDikunjungi[idTetangga] = true;

        const nodeAnak = {
          id: idTetangga,
          induk: nodeSekarang.id,
          anak: []
        };

        nodeSekarang.anak.push(nodeAnak);
        antrean.push(nodeAnak);
      }
    }
  }

  return akar;
}

function ruteGreedy(graph, idAwal, daftarIdTujuan) {
  if (!idAwal || !daftarIdTujuan || daftarIdTujuan.length === 0) {
    return null;
  }

  if (!semuaTerhubung(graph, idAwal, daftarIdTujuan)) {
    return null;
  }

  const belumDikunjungi = [];
  for (let i = 0; i < daftarIdTujuan.length; i++) {
    belumDikunjungi.push(daftarIdTujuan[i]);
  }

  let posisiSekarang = idAwal;
  const urutan = [idAwal];
  const ruas = [];
  let total = 0;

  while (belumDikunjungi.length > 0) {
    let indeksTerbaik = -1;
    let hasilTerbaik = null;
    let jarakTerpendek = Infinity;

    for (let i = 0; i < belumDikunjungi.length; i++) {
      const calonTujuan = belumDikunjungi[i];
      const hasilCalon = dijkstra(graph, posisiSekarang, calonTujuan);

      if (hasilCalon.jarak < jarakTerpendek) {
        jarakTerpendek = hasilCalon.jarak;
        hasilTerbaik = hasilCalon;
        indeksTerbaik = i;
      }
    }

    if (indeksTerbaik === -1 || hasilTerbaik === null) {
      return null;
    }

    const tujuanTerpilih = belumDikunjungi[indeksTerbaik];
    belumDikunjungi.splice(indeksTerbaik, 1);

    urutan.push(tujuanTerpilih);
    ruas.push({
      dari: posisiSekarang,
      ke: tujuanTerpilih,
      jarak: hasilTerbaik.jarak,
      jalur: hasilTerbaik.jalur
    });

    total = total + hasilTerbaik.jarak;
    posisiSekarang = tujuanTerpilih;
  }

  return {
    urutan: urutan,
    ruas: ruas,
    total: total
  };
}
