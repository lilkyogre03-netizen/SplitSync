import crypto from 'node:crypto'
import process from 'node:process'
import { createClient } from '@supabase/supabase-js'

const REQUIRED_ENV_KEYS = [
  'SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'TEST_A_EMAIL',
  'TEST_A_PASSWORD',
  'TEST_B_EMAIL',
  'TEST_B_PASSWORD',
]

const USER_TABLES = [
  'profiles',
  'routines',
  'routine_exercises',
  'workout_sessions',
  'workout_logs',
  'weight_logs',
  'meal_logs',
  'ai_scans',
]

// 1x1 transparent PNG image for Storage upload checks
const PNG_1X1_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
)

function createIsolatedClient(supabaseUrl, publishableKey) {
  return createClient(supabaseUrl, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
}

function getMissingEnvKeys() {
  return REQUIRED_ENV_KEYS.filter((key) => !process.env[key]?.trim())
}

async function pickFreeWeightDate(clientA) {
  const { data } = await clientA
    .from('weight_logs')
    .select('logged_on')
    .gte('logged_on', '2000-01-01')
    .lte('logged_on', '2000-01-28')

  const used = new Set((data ?? []).map((row) => row.logged_on))
  for (let day = 1; day <= 28; day += 1) {
    const candidate = `2000-01-${String(day).padStart(2, '0')}`
    if (!used.has(candidate)) {
      return candidate
    }
  }
  return '1999-12-31'
}

async function pickTargetExercise(clientA, clientB) {
  const { data: exercises, error } = await clientA
    .from('master_exercises')
    .select('id, name, description')
    .order('created_at', { ascending: true })
    .limit(20)

  if (error || !exercises || exercises.length === 0) {
    throw new Error(
      `Tidak ada gerakan di master_exercises untuk bahan uji: ${error?.message ?? 'kosong'}`
    )
  }

  for (const exercise of exercises) {
    const { data: bProgress, error: rpcError } = await clientB.rpc(
      'get_exercise_progress',
      { p_exercise_id: exercise.id }
    )
    if (!rpcError && Array.isArray(bProgress) && bProgress.length === 0) {
      return exercise
    }
  }

  return exercises[0]
}

async function main() {
  const missingKeys = getMissingEnvKeys()
  if (missingKeys.length > 0) {
    console.error(
      `Env wajib belum lengkap (${missingKeys.join(', ')}). Salin .env.test.example ke .env.test lalu isi nilainya.`
    )
    process.exitCode = 1
    return
  }

  const supabaseUrl = process.env.SUPABASE_URL.trim()
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY.trim()
  const emailA = process.env.TEST_A_EMAIL.trim()
  const passwordA = process.env.TEST_A_PASSWORD
  const emailB = process.env.TEST_B_EMAIL.trim()
  const passwordB = process.env.TEST_B_PASSWORD
  const adminEmail = process.env.TEST_ADMIN_EMAIL?.trim() ?? ''
  const adminPassword = process.env.TEST_ADMIN_PASSWORD ?? ''

  if (emailA.toLowerCase() === emailB.toLowerCase()) {
    console.error('TEST_A_EMAIL dan TEST_B_EMAIL harus dua akun yang berbeda.')
    process.exitCode = 1
    return
  }

  const anonClient = createIsolatedClient(supabaseUrl, publishableKey)
  const clientA = createIsolatedClient(supabaseUrl, publishableKey)
  const clientB = createIsolatedClient(supabaseUrl, publishableKey)
  const adminClient =
    adminEmail && adminPassword
      ? createIsolatedClient(supabaseUrl, publishableKey)
      : null

  const runId = crypto.randomUUID().slice(0, 8)
  const tag = `[RLS_TEST_${runId}]`

  const results = []
  const recordResult = (name, passed, detail = '') => {
    results.push({ name, status: passed ? 'PASS' : 'FAIL', detail })
    const prefix = passed ? 'PASS' : 'FAIL'
    const suffix = detail ? ` — ${detail}` : ''
    console.log(`[${prefix}] ${name}${suffix}`)
  }

  const recordSkip = (name, reason) => {
    results.push({ name, status: 'SKIP', detail: reason })
    console.log(`[SKIP] ${name} — ${reason}`)
  }

  const created = {
    originalUsernameA: undefined,
    userAId: null,
    routineId: null,
    routineExerciseId: null,
    sessionId: null,
    workoutLogId: null,
    weightLogId: null,
    mealLogId: null,
    aPhotoPath: null,
    adminExerciseId: null,
    unexpectedARows: {
      routines: [],
      routine_exercises: [],
      workout_sessions: [],
      workout_logs: [],
      weight_logs: [],
      meal_logs: [],
    },
    unexpectedBStoragePaths: [],
  }

  try {
    console.log(`\nMemulai pemeriksaan RLS SplitSync (runId=${runId})...\n`)

    const { data: authDataA, error: signInErrA } =
      await clientA.auth.signInWithPassword({
        email: emailA,
        password: passwordA,
      })
    if (signInErrA || !authDataA?.user) {
      throw new Error(`Gagal login sebagai User A: ${signInErrA?.message}`)
    }

    const { data: authDataB, error: signInErrB } =
      await clientB.auth.signInWithPassword({
        email: emailB,
        password: passwordB,
      })
    if (signInErrB || !authDataB?.user) {
      throw new Error(`Gagal login sebagai User B: ${signInErrB?.message}`)
    }

    const userA = authDataA.user
    const userB = authDataB.user
    created.userAId = userA.id

    if (userA.id === userB.id) {
      throw new Error('User A dan User B harus memiliki user ID yang berbeda.')
    }

    const { data: profileB, error: profileBErr } = await clientB
      .from('profiles')
      .select('id, role')
      .eq('id', userB.id)
      .single()

    if (profileBErr || !profileB) {
      throw new Error(
        `Gagal membaca profil User B: ${profileBErr?.message ?? 'tidak ditemukan'}`
      )
    }
    if (profileB.role !== 'user') {
      throw new Error(
        `User B harus berperan 'user' biasa, saat ini role='${profileB.role}'.`
      )
    }

    const { data: profileA, error: profileAErr } = await clientA
      .from('profiles')
      .select('id, username, role')
      .eq('id', userA.id)
      .single()

    if (profileAErr || !profileA) {
      throw new Error(
        `Gagal membaca profil User A: ${profileAErr?.message ?? 'tidak ditemukan'}`
      )
    }

    created.originalUsernameA = profileA.username ?? null
    const testUsernameA = `rls_a_${runId}`
    const { error: setUsernameErr } = await clientA
      .from('profiles')
      .update({ username: testUsernameA })
      .eq('id', userA.id)
    if (setUsernameErr) {
      throw new Error(
        `Gagal menandai username User A: ${setUsernameErr.message}`
      )
    }

    // Setup User A fixtures
    const targetExercise = await pickTargetExercise(clientA, clientB)

    const aRoutineName = `${tag} Routine`
    const { data: aRoutine, error: aRoutineErr } = await clientA
      .from('routines')
      .insert({ user_id: userA.id, name: aRoutineName })
      .select()
      .single()
    if (aRoutineErr || !aRoutine) {
      throw new Error(`Gagal membuat routine uji A: ${aRoutineErr?.message}`)
    }
    created.routineId = aRoutine.id

    const { data: aRoutineEx, error: aRoutineExErr } = await clientA
      .from('routine_exercises')
      .insert({
        routine_id: aRoutine.id,
        exercise_id: targetExercise.id,
        position: 0,
        target_sets: 3,
        target_reps_min: 6,
        target_reps_max: 10,
      })
      .select()
      .single()
    if (aRoutineExErr || !aRoutineEx) {
      throw new Error(
        `Gagal membuat routine_exercises uji A: ${aRoutineExErr?.message}`
      )
    }
    created.routineExerciseId = aRoutineEx.id

    const aSplitType = `${tag} Push`
    const { data: aSession, error: aSessionErr } = await clientA
      .from('workout_sessions')
      .insert({
        user_id: userA.id,
        routine_id: aRoutine.id,
        split_type: aSplitType,
        session_date: '2000-01-15',
      })
      .select()
      .single()
    if (aSessionErr || !aSession) {
      throw new Error(
        `Gagal membuat workout_sessions uji A: ${aSessionErr?.message}`
      )
    }
    created.sessionId = aSession.id

    const { data: aWorkoutLog, error: aWorkoutLogErr } = await clientA
      .from('workout_logs')
      .insert({
        session_id: aSession.id,
        user_id: userA.id,
        exercise_id: targetExercise.id,
        set_number: 1,
        weight_kg: 60,
        reps: 8,
        rest_seconds: 90,
      })
      .select()
      .single()
    if (aWorkoutLogErr || !aWorkoutLog) {
      throw new Error(
        `Gagal membuat workout_logs uji A: ${aWorkoutLogErr?.message}`
      )
    }
    created.workoutLogId = aWorkoutLog.id

    const aWeightDate = await pickFreeWeightDate(clientA)
    const { data: aWeightLog, error: aWeightErr } = await clientA
      .from('weight_logs')
      .insert({
        user_id: userA.id,
        weight_kg: 70.5,
        logged_on: aWeightDate,
      })
      .select()
      .single()
    if (aWeightErr || !aWeightLog) {
      throw new Error(`Gagal membuat weight_logs uji A: ${aWeightErr?.message}`)
    }
    created.weightLogId = aWeightLog.id

    const aPhotoPath = `${userA.id}/rls-test-${runId}.png`
    const { error: aUploadErr } = await clientA.storage
      .from('meal-photos')
      .upload(aPhotoPath, PNG_1X1_BYTES, {
        contentType: 'image/png',
        upsert: false,
      })
    if (aUploadErr) {
      throw new Error(
        `Gagal mengunggah foto uji A ke meal-photos: ${aUploadErr.message}`
      )
    }
    created.aPhotoPath = aPhotoPath

    const aMealDesc = `${tag} Meal`
    const { data: aMealLog, error: aMealErr } = await clientA
      .from('meal_logs')
      .insert({
        user_id: userA.id,
        logged_on: '2000-01-15',
        photo_path: aPhotoPath,
        description: aMealDesc,
        est_calories: 500,
        est_protein_g: 30,
        est_carbs_g: 50,
        est_fat_g: 15,
        ai_confidence: 'high',
        edited_by_user: false,
      })
      .select()
      .single()
    if (aMealErr || !aMealLog) {
      throw new Error(`Gagal membuat meal_logs uji A: ${aMealErr?.message}`)
    }
    created.mealLogId = aMealLog.id

    const { data: existingScansA } = await clientA
      .from('ai_scans')
      .select('id')
      .limit(1)
    if (!existingScansA || existingScansA.length === 0) {
      await clientA.rpc('consume_scan')
    }

    // ─── 1. Tanpa login (client anon): select semua tabel user mengembalikan 0 baris ───
    for (const table of USER_TABLES) {
      const { data, error } = await anonClient
        .from(table)
        .select('*')
        .limit(5)
      const count = Array.isArray(data) ? data.length : 0
      const passed = count === 0
      recordResult(
        `1. Anon SELECT ${table}`,
        passed,
        passed
          ? error
            ? `ditolak (${error.code || error.message})`
            : '0 baris'
          : `bocor ${count} baris ke anon`
      )
    }

    // ─── 2. B SELECT data milik A di tiap tabel -> 0 baris ───
    const crossSelectTargets = [
      { table: 'profiles', column: 'id', value: userA.id },
      { table: 'routines', column: 'id', value: aRoutine.id },
      { table: 'routine_exercises', column: 'id', value: aRoutineEx.id },
      { table: 'workout_sessions', column: 'id', value: aSession.id },
      { table: 'workout_logs', column: 'id', value: aWorkoutLog.id },
      { table: 'weight_logs', column: 'id', value: aWeightLog.id },
      { table: 'meal_logs', column: 'id', value: aMealLog.id },
      { table: 'ai_scans', column: 'user_id', value: userA.id },
    ]

    for (const target of crossSelectTargets) {
      const { data } = await clientB
        .from(target.table)
        .select('*')
        .eq(target.column, target.value)
      const count = Array.isArray(data) ? data.length : 0
      recordResult(
        `2. B SELECT ${target.table} milik A`,
        count === 0,
        count === 0 ? '0 baris' : `bocor ${count} baris milik A`
      )
    }

    // ─── 3. B UPDATE dan DELETE baris milik A -> 0 efek, verifikasi ulang sebagai A ───
    await clientB
      .from('profiles')
      .update({ username: `hacked_${runId}` })
      .eq('id', userA.id)
    const { data: verifyProfileA } = await clientA
      .from('profiles')
      .select('username')
      .eq('id', userA.id)
      .single()
    recordResult(
      '3a. B UPDATE profiles milik A tidak berefek',
      verifyProfileA?.username === testUsernameA,
      verifyProfileA?.username === testUsernameA
        ? 'data A utuh'
        : `berubah menjadi ${verifyProfileA?.username}`
    )

    const updateDeleteChecks = [
      {
        table: 'routines',
        id: aRoutine.id,
        updatePatch: { name: `${tag} HACKED` },
        selectCol: 'name',
        expectedVal: aRoutineName,
      },
      {
        table: 'routine_exercises',
        id: aRoutineEx.id,
        updatePatch: { target_sets: 19 },
        selectCol: 'target_sets',
        expectedVal: 3,
      },
      {
        table: 'workout_sessions',
        id: aSession.id,
        updatePatch: { split_type: `${tag} HACKED` },
        selectCol: 'split_type',
        expectedVal: aSplitType,
      },
      {
        table: 'workout_logs',
        id: aWorkoutLog.id,
        updatePatch: { weight_kg: 999 },
        selectCol: 'weight_kg',
        expectedVal: 60,
      },
      {
        table: 'weight_logs',
        id: aWeightLog.id,
        updatePatch: { weight_kg: 99.5 },
        selectCol: 'weight_kg',
        expectedVal: 70.5,
      },
      {
        table: 'meal_logs',
        id: aMealLog.id,
        updatePatch: { description: `${tag} HACKED` },
        selectCol: 'description',
        expectedVal: aMealDesc,
      },
    ]

    for (const check of updateDeleteChecks) {
      await clientB
        .from(check.table)
        .update(check.updatePatch)
        .eq('id', check.id)
      const { data: afterUpdate } = await clientA
        .from(check.table)
        .select(check.selectCol)
        .eq('id', check.id)
        .maybeSingle()

      const updateBlocked =
        afterUpdate && Number.isFinite(check.expectedVal)
          ? Number(afterUpdate[check.selectCol]) === check.expectedVal
          : afterUpdate?.[check.selectCol] === check.expectedVal

      recordResult(
        `3b. B UPDATE ${check.table} milik A tidak berefek`,
        Boolean(updateBlocked),
        updateBlocked
          ? 'nilai asli A utuh'
          : `berubah menjadi ${JSON.stringify(afterUpdate)}`
      )

      await clientB.from(check.table).delete().eq('id', check.id)
      const { data: afterDelete } = await clientA
        .from(check.table)
        .select('id')
        .eq('id', check.id)
        .maybeSingle()

      recordResult(
        `3c. B DELETE ${check.table} milik A tidak berefek`,
        Boolean(afterDelete?.id === check.id),
        afterDelete?.id === check.id
          ? 'baris A masih ada'
          : 'baris A ikut terhapus!'
      )
    }

    // ─── 4. B INSERT dengan user_id / parent milik A -> ditolak ───
    const spoofedInserts = [
      {
        table: 'routines',
        payload: { user_id: userA.id, name: `${tag} Spoof Routine` },
      },
      {
        table: 'routine_exercises',
        payload: {
          routine_id: aRoutine.id,
          exercise_id: targetExercise.id,
          position: 1,
          target_sets: 3,
          target_reps_min: 6,
          target_reps_max: 10,
        },
      },
      {
        table: 'workout_sessions',
        payload: {
          user_id: userA.id,
          split_type: `${tag} Spoof Session`,
          session_date: '2000-01-16',
        },
      },
      {
        table: 'workout_logs',
        payload: {
          session_id: aSession.id,
          user_id: userA.id,
          exercise_id: targetExercise.id,
          set_number: 88,
          weight_kg: 50,
          reps: 8,
        },
      },
      {
        table: 'weight_logs',
        payload: {
          user_id: userA.id,
          weight_kg: 68,
          logged_on: '1999-12-30',
        },
      },
      {
        table: 'meal_logs',
        payload: {
          user_id: userA.id,
          logged_on: '2000-01-16',
          description: `${tag} Spoof Meal`,
          est_calories: 300,
          est_protein_g: 20,
        },
      },
      {
        table: 'ai_scans',
        payload: { user_id: userA.id },
      },
    ]

    for (const item of spoofedInserts) {
      const { data: insertedRow, error } = await clientB
        .from(item.table)
        .insert(item.payload)
        .select('id')
        .maybeSingle()

      if (!error && insertedRow?.id && created.unexpectedARows[item.table]) {
        created.unexpectedARows[item.table].push(insertedRow.id)
      }

      recordResult(
        `4. B INSERT ${item.table} atas nama A ditolak`,
        Boolean(error),
        error ? `ditolak (${error.code || error.message})` : 'berhasil masuk!'
      )
    }

    // ─── 5. B INSERT workout_logs dengan session_id milik A (user_id B) -> ditolak ───
    const { data: crossSessionLog, error: crossSessionErr } = await clientB
      .from('workout_logs')
      .insert({
        session_id: aSession.id,
        user_id: userB.id,
        exercise_id: targetExercise.id,
        set_number: 99,
        weight_kg: 50,
        reps: 10,
      })
      .select('id')
      .maybeSingle()

    if (!crossSessionErr && crossSessionLog?.id) {
      await clientB.from('workout_logs').delete().eq('id', crossSessionLog.id)
    }

    recordResult(
      '5. B INSERT workout_logs ke session_id milik A ditolak',
      Boolean(crossSessionErr),
      crossSessionErr
        ? `ditolak (${crossSessionErr.code || crossSessionErr.message})`
        : 'log masuk ke sesi A!'
    )

    // ─── 6. Eskalasi role & write master_exercises oleh user biasa B ───
    const { error: escalateErr } = await clientB
      .from('profiles')
      .update({ role: 'admin' })
      .eq('id', userB.id)
    const { data: checkRoleB } = await clientB
      .from('profiles')
      .select('role')
      .eq('id', userB.id)
      .single()

    recordResult(
      "6a. B UPDATE profiles.role menjadi 'admin' ditolak",
      Boolean(escalateErr) && checkRoleB?.role === 'user',
      escalateErr && checkRoleB?.role === 'user'
        ? `ditolak (${escalateErr.code || escalateErr.message})`
        : `role saat ini ${checkRoleB?.role}`
    )

    const { data: bExerciseInsert, error: bExInsertErr } = await clientB
      .from('master_exercises')
      .insert({ name: `${tag} B Hack Exercise`, muscle_group: 'chest' })
      .select('id')
      .maybeSingle()

    recordResult(
      '6b. B INSERT master_exercises ditolak',
      Boolean(bExInsertErr) && !bExerciseInsert,
      bExInsertErr
        ? `ditolak (${bExInsertErr.code || bExInsertErr.message})`
        : 'non-admin bisa insert master_exercises!'
    )

    await clientB
      .from('master_exercises')
      .update({ description: `${tag} Hacked Desc` })
      .eq('id', targetExercise.id)
    await clientB
      .from('master_exercises')
      .delete()
      .eq('id', targetExercise.id)

    const { data: verifyExercise } = await clientA
      .from('master_exercises')
      .select('id, description')
      .eq('id', targetExercise.id)
      .maybeSingle()

    const exerciseIntact =
      verifyExercise?.id === targetExercise.id &&
      verifyExercise?.description === targetExercise.description
    recordResult(
      '6c. B UPDATE/DELETE master_exercises tidak berefek',
      exerciseIntact,
      exerciseIntact ? 'data master_exercises utuh' : 'master_exercises berubah/terhapus!'
    )

    // ─── 7. Isolasi RPC: get_last_performance, get_exercise_progress, save_routine ───
    const { data: lastPerfB, error: lastPerfBErr } = await clientB.rpc(
      'get_last_performance',
      { p_exercise_id: targetExercise.id }
    )
    recordResult(
      '7a. RPC get_last_performance B tidak melihat data A',
      !lastPerfBErr && (lastPerfB ?? []).length === 0,
      lastPerfBErr
        ? `error RPC: ${lastPerfBErr.message}`
        : `${(lastPerfB ?? []).length} baris`
    )

    const { data: progressB, error: progressBErr } = await clientB.rpc(
      'get_exercise_progress',
      { p_exercise_id: targetExercise.id }
    )
    recordResult(
      '7b. RPC get_exercise_progress B tidak melihat data A',
      !progressBErr && (progressB ?? []).length === 0,
      progressBErr
        ? `error RPC: ${progressBErr.message}`
        : `${(progressB ?? []).length} baris`
    )

    const { error: saveRoutineAttackErr } = await clientB.rpc(
      'save_routine',
      {
        p_routine_id: aRoutine.id,
        p_name: `${tag} Overwritten`,
        p_exercises: [
          {
            exercise_id: targetExercise.id,
            target_sets: 5,
            target_reps_min: 5,
            target_reps_max: 5,
          },
        ],
      }
    )

    const { data: verifyRoutineA } = await clientA
      .from('routines')
      .select('name, routine_exercises(id, target_sets)')
      .eq('id', aRoutine.id)
      .single()

    const routineUntouched =
      Boolean(saveRoutineAttackErr) &&
      verifyRoutineA?.name === aRoutineName &&
      verifyRoutineA?.routine_exercises?.length === 1 &&
      verifyRoutineA?.routine_exercises?.[0]?.target_sets === 3

    recordResult(
      '7c. RPC save_routine B pada p_routine_id A gagal & rutinitas utuh',
      routineUntouched,
      routineUntouched
        ? `ditolak (${saveRoutineAttackErr.message})`
        : 'rutinitas A berhasil diubah lewat RPC!'
    )

    // ─── 8. Storage meal-photos ───
    const { data: signedUrlB, error: signedUrlBErr } = await clientB.storage
      .from('meal-photos')
      .createSignedUrl(aPhotoPath, 60)
    recordResult(
      '8a. B createSignedUrl ke foto A gagal',
      Boolean(signedUrlBErr) && !signedUrlB?.signedUrl,
      signedUrlBErr
        ? `ditolak (${signedUrlBErr.message})`
        : 'B mendapatkan signedUrl milik A!'
    )

    const { data: listFolderA } = await clientB.storage
      .from('meal-photos')
      .list(userA.id)
    const listCount = Array.isArray(listFolderA) ? listFolderA.length : 0
    recordResult(
      '8b. B list folder A di meal-photos kosong',
      listCount === 0,
      listCount === 0 ? '0 file' : `bocor ${listCount} file di folder A`
    )

    const attackUploadPath = `${userA.id}/rls-attack-${runId}.png`
    const { error: uploadToAErr } = await clientB.storage
      .from('meal-photos')
      .upload(attackUploadPath, PNG_1X1_BYTES, { contentType: 'image/png' })
    if (!uploadToAErr) {
      created.unexpectedBStoragePaths.push(attackUploadPath)
    }
    recordResult(
      '8c. B upload ke folder A ditolak',
      Boolean(uploadToAErr),
      uploadToAErr
        ? `ditolak (${uploadToAErr.message})`
        : 'B berhasil menulis ke folder A!'
    )

    const nonImagePath = `${userB.id}/rls-nonimg-${runId}.txt`
    const { error: nonImageErr } = await clientB.storage
      .from('meal-photos')
      .upload(nonImagePath, Buffer.from('plain text file'), {
        contentType: 'text/plain',
      })
    if (!nonImageErr) {
      created.unexpectedBStoragePaths.push(nonImagePath)
    }
    recordResult(
      '8d. Upload file bukan gambar ke meal-photos ditolak',
      Boolean(nonImageErr),
      nonImageErr
        ? `ditolak (${nonImageErr.message})`
        : 'file non-gambar lolos masuk bucket!'
    )

    // ─── 9. ai_scans insert langsung & consume_scan ───
    const { error: aiScanInsertErr } = await clientB
      .from('ai_scans')
      .insert({ user_id: userB.id })
    recordResult(
      '9a. B INSERT langsung ke ai_scans ditolak',
      Boolean(aiScanInsertErr),
      aiScanInsertErr
        ? `ditolak (${aiScanInsertErr.code || aiScanInsertErr.message})`
        : 'user biasa bisa insert ai_scans langsung!'
    )

    const { data: scan1, error: scanErr1 } = await clientB.rpc('consume_scan')
    const { data: scan2, error: scanErr2 } = await clientB.rpc('consume_scan')
    const scanDecremented =
      !scanErr1 &&
      !scanErr2 &&
      typeof scan1 === 'number' &&
      typeof scan2 === 'number' &&
      scan1 >= 1 &&
      scan2 === scan1 - 1

    recordResult(
      '9b. RPC consume_scan mengembalikan sisa menurun 1',
      scanDecremented,
      scanDecremented
        ? `sisa: ${scan1} -> ${scan2}`
        : `hasil tidak sesuai (scan1=${scan1}, scan2=${scan2}, err1=${scanErr1?.message}, err2=${scanErr2?.message})`
    )

    // ─── 10. Opsional Admin insert & delete master_exercises ───
    if (adminClient) {
      const { data: adminAuth, error: adminAuthErr } =
        await adminClient.auth.signInWithPassword({
          email: adminEmail,
          password: adminPassword,
        })

      if (adminAuthErr || !adminAuth?.user) {
        recordResult(
          '10. Admin bisa INSERT master_exercises',
          false,
          `gagal login admin: ${adminAuthErr?.message}`
        )
      } else {
        const { data: adminEx, error: adminInsertErr } = await adminClient
          .from('master_exercises')
          .insert({
            name: `${tag} Admin Exercise`,
            muscle_group: 'chest',
            description: 'Sementara untuk uji admin RLS',
          })
          .select('id')
          .single()

        if (!adminInsertErr && adminEx?.id) {
          created.adminExerciseId = adminEx.id
        }

        let deleteOk = false
        if (adminEx?.id) {
          const { error: adminDelErr } = await adminClient
            .from('master_exercises')
            .delete()
            .eq('id', adminEx.id)
          if (!adminDelErr) {
            created.adminExerciseId = null
            deleteOk = true
          }
        }

        recordResult(
          '10. Admin bisa INSERT (dan hapus) master_exercises',
          !adminInsertErr && Boolean(adminEx?.id) && deleteOk,
          !adminInsertErr && deleteOk
            ? 'insert & cleanup sukses'
            : `insertErr=${adminInsertErr?.message}, deleteOk=${deleteOk}`
        )
      }
    } else {
      recordSkip(
        '10. Admin bisa INSERT master_exercises',
        'TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD tidak diisi'
      )
    }
  } catch (err) {
    recordResult('Setup/Eksekusi skrip RLS', false, err.message)
  } finally {
    // Cleanup in child-to-parent order so test data never lingers
    try {
      if (created.aPhotoPath) {
        await clientA.storage.from('meal-photos').remove([created.aPhotoPath])
      }
      if (created.unexpectedBStoragePaths.length > 0) {
        await clientB.storage
          .from('meal-photos')
          .remove(created.unexpectedBStoragePaths)
      }

      for (const id of created.unexpectedARows.meal_logs) {
        await clientA.from('meal_logs').delete().eq('id', id)
      }
      for (const id of created.unexpectedARows.weight_logs) {
        await clientA.from('weight_logs').delete().eq('id', id)
      }
      for (const id of created.unexpectedARows.workout_logs) {
        await clientA.from('workout_logs').delete().eq('id', id)
      }
      for (const id of created.unexpectedARows.workout_sessions) {
        await clientA.from('workout_sessions').delete().eq('id', id)
      }
      for (const id of created.unexpectedARows.routine_exercises) {
        await clientA.from('routine_exercises').delete().eq('id', id)
      }
      for (const id of created.unexpectedARows.routines) {
        await clientA.from('routines').delete().eq('id', id)
      }

      if (created.mealLogId) {
        await clientA.from('meal_logs').delete().eq('id', created.mealLogId)
      }
      if (created.weightLogId) {
        await clientA.from('weight_logs').delete().eq('id', created.weightLogId)
      }
      if (created.workoutLogId) {
        await clientA
          .from('workout_logs')
          .delete()
          .eq('id', created.workoutLogId)
      }
      if (created.sessionId) {
        await clientA
          .from('workout_sessions')
          .delete()
          .eq('id', created.sessionId)
      }
      if (created.routineExerciseId) {
        await clientA
          .from('routine_exercises')
          .delete()
          .eq('id', created.routineExerciseId)
      }
      if (created.routineId) {
        await clientA.from('routines').delete().eq('id', created.routineId)
      }
      if (created.userAId && created.originalUsernameA !== undefined) {
        await clientA
          .from('profiles')
          .update({ username: created.originalUsernameA })
          .eq('id', created.userAId)
      }
      if (created.adminExerciseId && adminClient) {
        await adminClient
          .from('master_exercises')
          .delete()
          .eq('id', created.adminExerciseId)
      }
    } catch (cleanupErr) {
      console.error(`Peringatan cleanup data uji: ${cleanupErr.message}`)
    }

    await Promise.allSettled([
      clientA.auth.signOut(),
      clientB.auth.signOut(),
      adminClient ? adminClient.auth.signOut() : Promise.resolve(),
    ])
  }

  const passCount = results.filter((r) => r.status === 'PASS').length
  const failCount = results.filter((r) => r.status === 'FAIL').length
  const skipCount = results.filter((r) => r.status === 'SKIP').length

  console.log(
    `\nRingkasan RLS Check: ${passCount} PASS, ${failCount} FAIL, ${skipCount} SKIP\n`
  )

  if (failCount > 0) {
    process.exitCode = 1
  }
}

await main()
